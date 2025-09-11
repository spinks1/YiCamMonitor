import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import type { MotionEvent, Camera } from "@shared/schema";

interface MotionEventsPanelProps {
  cameras: Camera[];
  isOpen: boolean;
  onToggle: () => void;
}

export function MotionEventsPanel({ cameras, isOpen, onToggle }: MotionEventsPanelProps) {
  const [selectedCameraId, setSelectedCameraId] = useState<string>("all");
  const { toast } = useToast();

  // Fetch motion events
  const { data: motionEvents = [], refetch } = useQuery<MotionEvent[]>({
    queryKey: ["/api/motion-events", selectedCameraId],
    queryFn: async () => {
      if (selectedCameraId === "all") {
        // Get events for all cameras
        const promises = cameras.map(async (camera) => {
          const response = await fetch(`/api/motion-events?cameraId=${camera.id}`);
          return response.json();
        });
        const results = await Promise.all(promises);
        return results.flat().sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());
      } else {
        const response = await fetch(`/api/motion-events?cameraId=${selectedCameraId}`);
        return response.json();
      }
    },
    enabled: isOpen,
  });

  // WebSocket for real-time motion events
  useWebSocket("/ws", {
    onMessage: (message) => {
      if (message.type === "motion_detected") {
        refetch();
        toast({
          title: "Motion Detected!",
          description: `Motion detected on ${cameras.find(c => c.id === message.cameraId)?.name || "Unknown Camera"} with ${message.confidence}% confidence`,
          variant: "default",
        });
      }
    },
  });

  const getCameraName = (cameraId: string) => {
    return cameras.find(c => c.id === cameraId)?.name || "Unknown Camera";
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "bg-destructive";
    if (confidence >= 60) return "bg-warning";
    return "bg-success";
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "Just now";
  };

  // Simulate motion detection for demo
  const simulateMotionDetection = async () => {
    const randomCamera = cameras[Math.floor(Math.random() * cameras.length)];
    if (!randomCamera) return;

    try {
      const response = await fetch("/api/motion-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cameraId: randomCamera.id,
          confidence: Math.floor(Math.random() * 40) + 60, // 60-99% confidence
          detectedAt: new Date().toISOString(),
          boundingBox: JSON.stringify({
            x: Math.floor(Math.random() * 200),
            y: Math.floor(Math.random() * 200),
            width: 100,
            height: 100,
          }),
        }),
      });

      if (response.ok) {
        refetch();
      }
    } catch (error) {
      console.error("Failed to create motion event:", error);
    }
  };

  if (!isOpen) {
    return (
      <div className="fixed top-20 right-4 z-40">
        <Button
          onClick={onToggle}
          size="sm"
          variant="outline"
          className="shadow-lg bg-card"
          data-testid="button-open-motion-panel"
        >
          <span className="material-icons text-sm mr-1">sensors</span>
          Motion Events
          {motionEvents.length > 0 && (
            <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 text-xs">
              {motionEvents.length > 9 ? "9+" : motionEvents.length}
            </Badge>
          )}
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed top-20 right-4 bottom-4 w-80 z-40">
      <Card className="h-full shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center">
              <span className="material-icons text-lg mr-2">sensors</span>
              Motion Events
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className="p-1"
              data-testid="button-close-motion-panel"
            >
              <span className="material-icons text-sm">close</span>
            </Button>
          </div>
          
          {/* Camera Filter */}
          <div className="flex items-center space-x-2">
            <select
              value={selectedCameraId}
              onChange={(e) => setSelectedCameraId(e.target.value)}
              className="flex-1 bg-background border border-border rounded px-2 py-1 text-sm"
              data-testid="select-motion-camera-filter"
            >
              <option value="all">All Cameras</option>
              {cameras.map((camera) => (
                <option key={camera.id} value={camera.id}>
                  {camera.name}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              onClick={simulateMotionDetection}
              className="px-2 py-1 text-xs"
              data-testid="button-simulate-motion"
            >
              Test
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0 flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto px-4 pb-4">
            {motionEvents.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <span className="material-icons text-4xl mb-2 block">sensors_off</span>
                <p className="text-sm">No motion detected</p>
                <p className="text-xs">Events will appear here when motion is detected</p>
              </div>
            ) : (
              <div className="space-y-3">
                {motionEvents.map((event) => (
                  <div
                    key={event.id}
                    className="bg-accent rounded-lg p-3 border transition-colors hover:bg-accent/80"
                    data-testid={`card-motion-event-${event.id}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="font-medium text-sm">
                          {getCameraName(event.cameraId)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatTimeAgo(event.detectedAt)}
                        </div>
                      </div>
                      <Badge
                        variant="secondary"
                        className={`text-xs ${getConfidenceColor(event.confidence)}`}
                        data-testid={`badge-motion-confidence-${event.id}`}
                      >
                        {event.confidence}%
                      </Badge>
                    </div>

                    {/* Motion Details */}
                    <div className="space-y-2">
                      <div className="bg-card rounded p-2">
                        <div className="text-xs font-medium text-muted-foreground mb-1">
                          Detection Time
                        </div>
                        <div className="text-xs" data-testid={`text-motion-time-${event.id}`}>
                          {new Date(event.detectedAt).toLocaleString()}
                        </div>
                      </div>

                      {event.boundingBox && (
                        <div className="bg-card rounded p-2">
                          <div className="text-xs font-medium text-muted-foreground mb-1">
                            Bounding Box
                          </div>
                          <div className="text-xs font-mono" data-testid={`text-motion-boundingbox-${event.id}`}>
                            {(() => {
                              try {
                                const box = JSON.parse(event.boundingBox);
                                return `x:${box.x}, y:${box.y}, w:${box.width}, h:${box.height}`;
                              } catch {
                                return "Invalid data";
                              }
                            })()}
                          </div>
                        </div>
                      )}

                      {event.thumbnailUrl && (
                        <div className="bg-card rounded p-2">
                          <div className="text-xs font-medium text-muted-foreground mb-1">
                            Thumbnail
                          </div>
                          <div className="w-full h-16 bg-gray-200 rounded flex items-center justify-center">
                            <span className="material-icons text-muted-foreground">image</span>
                          </div>
                        </div>
                      )}

                      {event.recordingId && (
                        <div className="bg-card rounded p-2">
                          <div className="text-xs font-medium text-muted-foreground mb-1">
                            Recording
                          </div>
                          <Button size="sm" variant="outline" className="h-6 px-2 text-xs">
                            View Recording
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}