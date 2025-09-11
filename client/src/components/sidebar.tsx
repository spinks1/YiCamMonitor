import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import type { Camera } from "@shared/schema";

interface SidebarProps {
  isOpen: boolean;
  cameras: Camera[];
  onAddCamera: () => void;
  onRefetch: () => void;
}

export function Sidebar({ isOpen, cameras, onAddCamera, onRefetch }: SidebarProps) {
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoveredCameras, setDiscoveredCameras] = useState<Array<{ip: string, model: string, name?: string}>>([]);
  const { toast } = useToast();

  // WebSocket for discovery updates
  useWebSocket("/ws", {
    onMessage: (message) => {
      if (message.type === "discovery_started") {
        setIsDiscovering(true);
        setDiscoveredCameras([]);
      } else if (message.type === "camera_discovered") {
        setDiscoveredCameras(prev => [...prev, message.camera]);
      } else if (message.type === "discovery_completed") {
        setIsDiscovering(false);
        toast({
          title: "Discovery Complete",
          description: `Found ${message.camerasFound} cameras`,
        });
      }
    },
  });

  const discoveryMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/cameras/discover"),
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to start camera discovery",
        variant: "destructive",
      });
      setIsDiscovering(false);
    },
  });

  const deleteCameraMutation = useMutation({
    mutationFn: (cameraId: string) => apiRequest("DELETE", `/api/cameras/${cameraId}`),
    onSuccess: () => {
      onRefetch();
      toast({
        title: "Success",
        description: "Camera removed successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove camera",
        variant: "destructive",
      });
    },
  });

  const startAllStreamsMutation = useMutation({
    mutationFn: async () => {
      const promises = cameras
        .filter(c => c.status !== "online")
        .map(c => apiRequest("POST", `/api/cameras/${c.id}/start-stream`));
      await Promise.all(promises);
    },
    onSuccess: () => {
      onRefetch();
      toast({
        title: "Success",
        description: "All streams started",
      });
    },
  });

  const stopAllStreamsMutation = useMutation({
    mutationFn: async () => {
      const promises = cameras
        .filter(c => c.status === "online")
        .map(c => apiRequest("POST", `/api/cameras/${c.id}/stop-stream`));
      await Promise.all(promises);
    },
    onSuccess: () => {
      onRefetch();
      toast({
        title: "Success",
        description: "All streams stopped",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "online": return "bg-success";
      case "offline": return "bg-destructive";
      case "reconnecting": return "bg-warning";
      default: return "bg-muted";
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case "online": return "text-success";
      case "offline": return "text-destructive";
      case "reconnecting": return "text-warning";
      default: return "text-muted-foreground";
    }
  };

  return (
    <aside 
      className={`
        bg-card border-r border-border w-80 flex-shrink-0 sidebar-transition fixed md:relative left-0 top-16 bottom-0 z-40
        ${isOpen ? "" : "sidebar-hidden"}
      `}
      data-testid="sidebar"
    >
      <div className="p-4 space-y-6 h-full overflow-y-auto">
        {/* Discovery Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Camera Discovery</h2>
            <Button
              size="sm"
              onClick={() => discoveryMutation.mutate()}
              disabled={discoveryMutation.isPending || isDiscovering}
              className="p-2 ripple-effect"
              data-testid="button-start-discovery"
            >
              <span className="material-icons text-sm">search</span>
            </Button>
          </div>
          
          {(isDiscovering || discoveredCameras.length > 0) && (
            <div className="bg-accent rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <div className={`w-2 h-2 rounded-full ${isDiscovering ? "bg-success status-indicator" : "bg-success"}`}></div>
                <span className="text-sm font-medium">
                  {isDiscovering ? "Scanning Network..." : "Discovery Complete"}
                </span>
              </div>
              <div className="text-xs text-muted-foreground" data-testid="text-cameras-found">
                Found {discoveredCameras.length} cameras
              </div>
              
              {discoveredCameras.map((camera, index) => (
                <div key={index} className="mt-2 flex items-center justify-between bg-card rounded-lg p-2">
                  <div>
                    <div className="font-medium text-xs">{camera.name || `Yi Camera (${camera.ip})`}</div>
                    <div className="text-xs text-muted-foreground">{camera.model}</div>
                  </div>
                  <Button size="sm" variant="outline" className="text-xs px-2 py-1" data-testid={`button-add-discovered-${index}`}>
                    Add
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Connected Cameras */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Connected Cameras</h2>
            <span className="text-sm text-muted-foreground" data-testid="text-camera-count">
              {cameras.length} cameras
            </span>
          </div>

          <div className="space-y-2">
            {cameras.map((camera) => (
              <div key={camera.id} className="bg-card border border-border rounded-lg p-3 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(camera.status)}`}></div>
                    <span className="font-medium text-sm" data-testid={`text-sidebar-camera-name-${camera.id}`}>
                      {camera.name}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive p-1"
                    onClick={() => deleteCameraMutation.mutate(camera.id)}
                    disabled={deleteCameraMutation.isPending}
                    data-testid={`button-remove-camera-${camera.id}`}
                  >
                    <span className="material-icons text-sm">close</span>
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <div data-testid={`text-camera-ip-${camera.id}`}>{camera.ip}</div>
                  <div data-testid={`text-camera-model-sidebar-${camera.id}`}>{camera.model}</div>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className={`text-xs px-2 py-1 rounded capitalize ${getStatusTextColor(camera.status)} ${
                    camera.status === "online" ? "bg-success/10" : 
                    camera.status === "offline" ? "bg-destructive/10" : 
                    "bg-warning/10"
                  }`} data-testid={`text-camera-status-sidebar-${camera.id}`}>
                    {camera.status}
                  </span>
                  <div className="flex space-x-1">
                    <Button variant="ghost" size="sm" className="p-1" data-testid={`button-sidebar-toggle-stream-${camera.id}`}>
                      <span className="material-icons text-xs">
                        {camera.status === "online" ? "pause" : "play_arrow"}
                      </span>
                    </Button>
                    <Button variant="ghost" size="sm" className="p-1" data-testid={`button-sidebar-settings-${camera.id}`}>
                      <span className="material-icons text-xs">settings</span>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-3">
          <h3 className="font-semibold">Quick Actions</h3>
          <div className="space-y-2">
            <Button
              className="w-full ripple-effect"
              onClick={onAddCamera}
              data-testid="button-add-camera"
            >
              <span className="material-icons text-sm mr-2">add</span>
              Add Camera
            </Button>
            <Button
              variant="outline"
              className="w-full ripple-effect"
              onClick={() => startAllStreamsMutation.mutate()}
              disabled={startAllStreamsMutation.isPending}
              data-testid="button-start-all-streams"
            >
              <span className="material-icons text-sm mr-2">play_circle</span>
              Start All Streams
            </Button>
            <Button
              variant="outline"
              className="w-full ripple-effect"
              onClick={() => stopAllStreamsMutation.mutate()}
              disabled={stopAllStreamsMutation.isPending}
              data-testid="button-stop-all-streams"
            >
              <span className="material-icons text-sm mr-2">pause_circle</span>
              Stop All Streams
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
