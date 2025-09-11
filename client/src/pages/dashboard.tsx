import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/sidebar";
import { CameraGrid } from "@/components/camera-grid";
import { AddCameraModal } from "@/components/add-camera-modal";
import { MotionEventsPanel } from "@/components/motion-events-panel";
import { Button } from "@/components/ui/button";
import { useWebSocket } from "@/hooks/use-websocket";
import type { Camera } from "@shared/schema";

export default function Dashboard() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isMotionPanelOpen, setIsMotionPanelOpen] = useState(false);
  const [gridLayout, setGridLayout] = useState<"2x2" | "3x3" | "list">("2x2");

  // Fetch cameras
  const { data: cameras = [], refetch } = useQuery<Camera[]>({
    queryKey: ["/api/cameras"],
  });

  // WebSocket connection for real-time updates
  useWebSocket("/ws", {
    onMessage: (message) => {
      if (message.type === "camera_status" || message.type === "recording_status") {
        refetch();
      }
    },
  });

  const onlineCameras = cameras.filter(c => c.status === "online").length;
  const recordingCameras = cameras.filter(c => c.isRecording).length;

  const gridClasses = {
    "2x2": "grid-cols-1 md:grid-cols-2",
    "3x3": "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
    "list": "grid-cols-1",
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 shadow-sm fixed top-0 left-0 right-0 z-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden p-2"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              data-testid="button-sidebar-toggle"
            >
              <span className="material-icons">menu</span>
            </Button>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="material-icons text-primary-foreground text-lg">videocam</span>
              </div>
              <h1 className="text-xl font-semibold text-foreground">Yi Camera Manager</h1>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" className="relative p-2" data-testid="button-notifications">
              <span className="material-icons">notifications</span>
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center">
                3
              </span>
            </Button>
            
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                <span className="material-icons text-secondary-foreground">person</span>
              </div>
              <span className="hidden sm:block text-sm font-medium" data-testid="text-username">Admin User</span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex pt-16">
        {/* Sidebar */}
        <Sidebar
          isOpen={isSidebarOpen}
          cameras={cameras}
          onAddCamera={() => setIsAddModalOpen(true)}
          onRefetch={refetch}
        />

        {/* Main Content */}
        <main className={`flex-1 overflow-auto transition-all duration-300 ${isSidebarOpen ? 'md:ml-80' : ''}`}>
          <div className="p-6">
            {/* Header Controls */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold">Camera Dashboard</h1>
                <p className="text-muted-foreground">Monitor all your Yi cameras in real-time</p>
              </div>
              
              <div className="flex items-center space-x-3">
                {/* Grid Layout Controls */}
                <div className="flex bg-secondary rounded-lg p-1">
                  <Button
                    variant={gridLayout === "2x2" ? "default" : "ghost"}
                    size="sm"
                    className="p-2"
                    onClick={() => setGridLayout("2x2")}
                    data-testid="button-grid-2x2"
                  >
                    <span className="material-icons text-sm">grid_view</span>
                  </Button>
                  <Button
                    variant={gridLayout === "3x3" ? "default" : "ghost"}
                    size="sm"
                    className="p-2"
                    onClick={() => setGridLayout("3x3")}
                    data-testid="button-grid-3x3"
                  >
                    <span className="material-icons text-sm">apps</span>
                  </Button>
                  <Button
                    variant={gridLayout === "list" ? "default" : "ghost"}
                    size="sm"
                    className="p-2"
                    onClick={() => setGridLayout("list")}
                    data-testid="button-grid-list"
                  >
                    <span className="material-icons text-sm">view_list</span>
                  </Button>
                </div>
                
                <Button variant="outline" size="sm" className="p-2" data-testid="button-fullscreen">
                  <span className="material-icons text-sm">fullscreen</span>
                </Button>
                <Button variant="outline" size="sm" className="p-2" data-testid="button-record-all">
                  <span className="material-icons text-sm">fiber_manual_record</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="p-2"
                  onClick={() => setIsMotionPanelOpen(!isMotionPanelOpen)}
                  data-testid="button-toggle-motion-events"
                >
                  <span className="material-icons text-sm">sensors</span>
                </Button>
              </div>
            </div>

            {/* Camera Grid */}
            <CameraGrid 
              cameras={cameras} 
              gridLayout={gridLayout}
              onAddCamera={() => setIsAddModalOpen(true)}
              onRefetch={refetch}
            />

            {/* Stats Summary */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-card rounded-lg p-4 border border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Cameras</p>
                    <p className="text-2xl font-bold" data-testid="text-total-cameras">{cameras.length}</p>
                  </div>
                  <span className="material-icons text-2xl text-primary">videocam</span>
                </div>
              </div>

              <div className="bg-card rounded-lg p-4 border border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Online</p>
                    <p className="text-2xl font-bold text-success" data-testid="text-online-cameras">{onlineCameras}</p>
                  </div>
                  <span className="material-icons text-2xl text-success">check_circle</span>
                </div>
              </div>

              <div className="bg-card rounded-lg p-4 border border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Recording</p>
                    <p className="text-2xl font-bold text-destructive" data-testid="text-recording-cameras">{recordingCameras}</p>
                  </div>
                  <span className="material-icons text-2xl text-destructive">fiber_manual_record</span>
                </div>
              </div>

              <div className="bg-card rounded-lg p-4 border border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Storage Used</p>
                    <p className="text-2xl font-bold" data-testid="text-storage-used">2.4GB</p>
                  </div>
                  <span className="material-icons text-2xl text-muted-foreground">storage</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Add Camera Modal */}
      <AddCameraModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          setIsAddModalOpen(false);
          refetch();
        }}
      />

      {/* Motion Events Panel */}
      <MotionEventsPanel
        cameras={cameras}
        isOpen={isMotionPanelOpen}
        onToggle={() => setIsMotionPanelOpen(!isMotionPanelOpen)}
      />
    </div>
  );
}
