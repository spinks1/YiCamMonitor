import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Recording, Camera } from "@shared/schema";

interface RecordingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  camera: Camera;
}

export function RecordingsModal({ isOpen, onClose, camera }: RecordingsModalProps) {
  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null);
  const [playbackUrl, setPlaybackUrl] = useState<string>("");
  const { toast } = useToast();

  // Fetch recordings for the camera
  const { data: recordings = [], refetch } = useQuery<Recording[]>({
    queryKey: ["/api/recordings", camera.id],
    queryFn: async () => {
      const response = await fetch(`/api/recordings?cameraId=${camera.id}`);
      return response.json();
    },
    enabled: isOpen,
  });

  // Fetch playback URL when recording is selected
  useEffect(() => {
    if (selectedRecording && selectedRecording.status === "completed") {
      fetch(`/api/recordings/${selectedRecording.id}/stream`)
        .then(response => response.json())
        .then(data => {
          if (data.playbackUrl) {
            setPlaybackUrl(data.playbackUrl);
          }
        })
        .catch(error => {
          console.error("Failed to get playback URL:", error);
          setPlaybackUrl("");
        });
    } else {
      setPlaybackUrl("");
    }
  }, [selectedRecording]);

  const deleteRecordingMutation = useMutation({
    mutationFn: (recordingId: string) => apiRequest("DELETE", `/api/recordings/${recordingId}`),
    onSuccess: () => {
      refetch();
      setSelectedRecording(null);
      toast({
        title: "Success",
        description: "Recording deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete recording",
        variant: "destructive",
      });
    },
  });

  const startNewRecordingMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/recordings", {
      cameraId: camera.id,
      filename: `recording_${camera.name}_${new Date().toISOString()}.mp4`,
      startTime: new Date().toISOString(),
      status: "recording",
    }),
    onSuccess: () => {
      refetch();
      toast({
        title: "Success",
        description: "Recording started",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to start recording",
        variant: "destructive",
      });
    },
  });

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "In progress";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return "Unknown";
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${Math.round(bytes / Math.pow(1024, i) * 100) / 100} ${sizes[i]}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "recording": return "bg-destructive";
      case "completed": return "bg-success";
      case "failed": return "bg-warning";
      default: return "bg-muted";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="dialog-recordings">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span className="material-icons">video_library</span>
            <span>Recordings - {camera.name}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recording List */}
          <div className="lg:col-span-1 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">All Recordings</h3>
              <Button
                size="sm"
                onClick={() => startNewRecordingMutation.mutate()}
                disabled={startNewRecordingMutation.isPending || camera.status !== "online"}
                data-testid="button-start-recording"
              >
                <span className="material-icons text-sm mr-1">fiber_manual_record</span>
                Record
              </Button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {recordings.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <span className="material-icons text-4xl mb-2 block">video_library</span>
                  <p>No recordings found</p>
                  <p className="text-xs">Start recording to save video</p>
                </div>
              ) : (
                recordings.map((recording) => (
                  <div
                    key={recording.id}
                    className={`bg-card border rounded-lg p-3 cursor-pointer transition-colors hover:bg-accent ${
                      selectedRecording?.id === recording.id ? "ring-2 ring-primary" : ""
                    }`}
                    onClick={() => setSelectedRecording(recording)}
                    data-testid={`card-recording-${recording.id}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="text-sm font-medium truncate">
                          {recording.filename}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(recording.startTime).toLocaleString()}
                        </div>
                      </div>
                      <Badge
                        variant="secondary"
                        className={`text-xs ${getStatusColor(recording.status)}`}
                        data-testid={`badge-recording-status-${recording.id}`}
                      >
                        {recording.status}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div>Duration: {formatDuration(recording.duration)}</div>
                      <div>Size: {formatFileSize(recording.fileSize)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recording Details & Player */}
          <div className="lg:col-span-2 space-y-4">
            {selectedRecording ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Recording Details</h3>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={selectedRecording.status === "recording"}
                        data-testid="button-download-recording"
                      >
                        <span className="material-icons text-sm mr-1">download</span>
                        Download
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteRecordingMutation.mutate(selectedRecording.id)}
                        disabled={deleteRecordingMutation.isPending}
                        data-testid="button-delete-recording"
                      >
                        <span className="material-icons text-sm mr-1">delete</span>
                        Delete
                      </Button>
                    </div>
                  </div>

                  {/* Video Player */}
                  <div className="bg-gray-900 rounded-lg aspect-video flex items-center justify-center relative overflow-hidden">
                    {selectedRecording.status === "recording" ? (
                      <div className="text-center text-white">
                        <span className="material-icons text-4xl mb-2 block animate-pulse">fiber_manual_record</span>
                        <div className="text-sm font-medium">Recording in Progress</div>
                        <div className="text-xs opacity-75">Live preview not available</div>
                      </div>
                    ) : selectedRecording.status === "completed" && playbackUrl ? (
                      <video
                        controls
                        className="w-full h-full object-contain"
                        src={playbackUrl}
                        data-testid="video-player"
                      >
                        Your browser does not support the video tag.
                      </video>
                    ) : selectedRecording.status === "completed" && !playbackUrl ? (
                      <div className="text-center text-white">
                        <span className="material-icons text-4xl mb-2 block animate-spin">sync</span>
                        <div className="text-sm font-medium">Loading Video...</div>
                        <div className="text-xs opacity-75">Please wait</div>
                      </div>
                    ) : (
                      <div className="text-center text-white/60">
                        <span className="material-icons text-4xl mb-2 block">error</span>
                        <div className="text-sm font-medium">Recording Failed</div>
                        <div className="text-xs opacity-75">Unable to play video</div>
                      </div>
                    )}
                  </div>

                  {/* Recording Information */}
                  <div className="bg-accent rounded-lg p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Start Time</label>
                        <div className="text-sm" data-testid="text-recording-start-time">
                          {new Date(selectedRecording.startTime).toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">End Time</label>
                        <div className="text-sm" data-testid="text-recording-end-time">
                          {selectedRecording.endTime 
                            ? new Date(selectedRecording.endTime).toLocaleString() 
                            : "In progress"
                          }
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Duration</label>
                        <div className="text-sm" data-testid="text-recording-duration">
                          {formatDuration(selectedRecording.duration)}
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">File Size</label>
                        <div className="text-sm" data-testid="text-recording-file-size">
                          {formatFileSize(selectedRecording.fileSize)}
                        </div>
                      </div>
                    </div>
                    <Separator />
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">File Name</label>
                      <div className="text-sm font-mono break-all" data-testid="text-recording-filename">
                        {selectedRecording.filename}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center text-muted-foreground py-12">
                <span className="material-icons text-6xl mb-4 block">video_library</span>
                <h3 className="text-lg font-medium mb-2">Select a Recording</h3>
                <p className="text-sm">Choose a recording from the list to view details and playback controls</p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}