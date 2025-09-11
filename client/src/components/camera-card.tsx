import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { RecordingsModal } from "./recordings-modal";
import { CameraSettingsModal } from "./camera-settings-modal";
import type { Camera } from "@shared/schema";

interface CameraCardProps {
  camera: Camera;
  onRefetch: () => void;
}

export function CameraCard({ camera, onRefetch }: CameraCardProps) {
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('en-US', { hour12: false }));
  const [isRecordingsModalOpen, setIsRecordingsModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const { toast } = useToast();

  // Update time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('en-US', { hour12: false }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleStreamMutation = useMutation({
    mutationFn: (action: "start" | "stop") =>
      apiRequest("POST", `/api/cameras/${camera.id}/${action}-stream`),
    onSuccess: () => {
      onRefetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to toggle stream",
        variant: "destructive",
      });
    },
  });

  const toggleRecordingMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", `/api/cameras/${camera.id}/toggle-recording`),
    onSuccess: () => {
      onRefetch();
      toast({
        title: "Success",
        description: `Recording ${camera.isRecording ? "stopped" : "started"}`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to toggle recording",
        variant: "destructive",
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

  const getStreamContent = () => {
    if (camera.status === "offline") {
      return (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-red-900/20 to-gray-900/20"></div>
          <div className="text-center text-white/40">
            <span className="material-icons text-4xl mb-2 block">videocam_off</span>
            <div className="text-sm font-medium">Camera Offline</div>
            <div className="text-xs opacity-75">No connection</div>
          </div>
        </>
      );
    } else if (camera.status === "reconnecting") {
      return (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-yellow-900/20 to-orange-900/20"></div>
          <div className="text-center text-white/60">
            <span className="material-icons text-4xl mb-2 block animate-spin">refresh</span>
            <div className="text-sm font-medium">Reconnecting...</div>
            <div className="text-xs opacity-75">Connection lost</div>
          </div>
        </>
      );
    } else {
      return (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-purple-900/20"></div>
          <div className="text-center text-white/80">
            <span className="material-icons text-4xl mb-2 block">videocam</span>
            <div className="text-sm font-medium">Live Stream</div>
            <div className="text-xs opacity-75">{camera.resolution} • {camera.fps}fps</div>
          </div>
        </>
      );
    }
  };

  return (
    <div className="bg-card rounded-xl shadow-lg overflow-hidden grid-item" data-testid={`card-camera-${camera.id}`}>
      <div className="relative">
        {/* Camera Feed Container */}
        <div className="camera-feed bg-gray-900 flex items-center justify-center relative">
          {getStreamContent()}
          
          {/* Stream Status Overlay */}
          <div className="absolute top-3 left-3 flex items-center space-x-2">
            <div className="flex items-center bg-black/50 rounded-full px-2 py-1">
              <div className={`w-2 h-2 rounded-full mr-2 ${
                camera.status === "online" ? "bg-red-500 status-indicator" : 
                camera.status === "reconnecting" ? "bg-yellow-500 animate-pulse" : 
                "bg-red-500"
              }`}></div>
              <span className="text-white text-xs font-medium">
                {camera.status === "online" ? "LIVE" : 
                 camera.status === "reconnecting" ? "RECONNECTING" : 
                 "OFFLINE"}
              </span>
            </div>
          </div>

          {/* Recording Indicator */}
          {camera.isRecording && camera.status === "online" && (
            <div className="absolute top-3 right-3">
              <div className="bg-black/50 rounded-full p-2">
                <span className="material-icons text-white text-sm">fiber_manual_record</span>
              </div>
            </div>
          )}

          {/* Timestamp */}
          <div className="absolute bottom-3 left-3">
            <div className="bg-black/50 rounded px-2 py-1">
              <span className="text-white text-xs font-mono" data-testid={`text-timestamp-${camera.id}`}>
                {currentTime}
              </span>
            </div>
          </div>
        </div>

        {/* Camera Info Bar */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold" data-testid={`text-camera-name-${camera.id}`}>{camera.name}</h3>
              <p className="text-sm text-muted-foreground" data-testid={`text-camera-model-${camera.id}`}>{camera.model}</p>
            </div>
            <div className="flex items-center space-x-1">
              <span className={`w-2 h-2 rounded-full ${getStatusColor(camera.status)}`}></span>
              <span className={`text-xs font-medium capitalize ${getStatusTextColor(camera.status)}`} data-testid={`text-camera-status-${camera.id}`}>
                {camera.status}
              </span>
            </div>
          </div>

          {/* Camera Controls */}
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <div className="flex space-x-2">
              <Button
                variant="ghost"
                size="sm"
                className="p-2"
                onClick={() => toggleStreamMutation.mutate(camera.status === "online" ? "stop" : "start")}
                disabled={toggleStreamMutation.isPending || camera.status === "reconnecting"}
                data-testid={`button-toggle-stream-${camera.id}`}
              >
                <span className="material-icons text-sm">
                  {camera.status === "online" ? "pause" : "play_arrow"}
                </span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="p-2"
                disabled={camera.status !== "online"}
                data-testid={`button-snapshot-${camera.id}`}
              >
                <span className="material-icons text-sm">photo_camera</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="p-2"
                onClick={() => toggleRecordingMutation.mutate()}
                disabled={toggleRecordingMutation.isPending || camera.status !== "online"}
                data-testid={`button-toggle-recording-${camera.id}`}
              >
                <span className="material-icons text-sm">videocam</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="p-2"
                onClick={() => setIsRecordingsModalOpen(true)}
                data-testid={`button-view-recordings-${camera.id}`}
              >
                <span className="material-icons text-sm">video_library</span>
              </Button>
            </div>
            <div className="flex space-x-2">
              <Button 
                variant="ghost" 
                size="sm" 
                className="p-2" 
                onClick={() => setIsSettingsModalOpen(true)}
                data-testid={`button-settings-${camera.id}`}
              >
                <span className="material-icons text-sm">settings</span>
              </Button>
              <Button variant="ghost" size="sm" className="p-2" data-testid={`button-fullscreen-${camera.id}`}>
                <span className="material-icons text-sm">fullscreen</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Recordings Modal */}
      <RecordingsModal
        isOpen={isRecordingsModalOpen}
        onClose={() => setIsRecordingsModalOpen(false)}
        camera={camera}
      />

      {/* Camera Settings Modal */}
      <CameraSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        camera={camera}
        onSuccess={onRefetch}
      />
    </div>
  );
}
