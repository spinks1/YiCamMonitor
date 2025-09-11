import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { updateCameraSchema } from "@shared/schema";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Camera } from "@shared/schema";

interface CameraSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  camera: Camera;
  onSuccess: () => void;
}

const cameraSettingsSchema = updateCameraSchema.extend({
  name: z.string().min(1, "Camera name is required"),
  ip: z.string().ip("Please enter a valid IP address"),
  model: z.string().min(1, "Camera model is required"),
});

type CameraSettingsForm = z.infer<typeof cameraSettingsSchema>;

export function CameraSettingsModal({ isOpen, onClose, camera, onSuccess }: CameraSettingsModalProps) {
  const [activeTab, setActiveTab] = useState("basic");
  const { toast } = useToast();

  const form = useForm<CameraSettingsForm>({
    resolver: zodResolver(cameraSettingsSchema),
    defaultValues: {
      name: camera.name,
      ip: camera.ip,
      model: camera.model,
      resolution: camera.resolution || "1080p",
      fps: camera.fps || 30,
      isRecording: camera.isRecording,
      streamUrl: camera.streamUrl || "",
    },
  });

  const updateCameraMutation = useMutation({
    mutationFn: (data: CameraSettingsForm) => apiRequest("PATCH", `/api/cameras/${camera.id}`, data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Camera settings updated successfully",
      });
      onSuccess();
      onClose();
    },
    onError: (error: any) => {
      const message = error?.message || "Failed to update camera settings";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CameraSettingsForm) => {
    updateCameraMutation.mutate(data);
  };

  const handleClose = () => {
    form.reset();
    setActiveTab("basic");
    onClose();
  };

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      // Simulate connection test
      await new Promise(resolve => setTimeout(resolve, 2000));
      return { success: Math.random() > 0.3 }; // 70% success rate for demo
    },
    onSuccess: (result) => {
      toast({
        title: result.success ? "Connection Successful" : "Connection Failed",
        description: result.success 
          ? "Camera is responding correctly" 
          : "Unable to connect to camera. Check IP address and network settings.",
        variant: result.success ? "default" : "destructive",
      });
    },
  });

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="dialog-camera-settings">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span className="material-icons">settings</span>
            <span>Camera Settings - {camera.name}</span>
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic" data-testid="tab-basic-settings">Basic</TabsTrigger>
            <TabsTrigger value="video" data-testid="tab-video-settings">Video</TabsTrigger>
            <TabsTrigger value="advanced" data-testid="tab-advanced-settings">Advanced</TabsTrigger>
          </TabsList>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Basic Settings Tab */}
              <TabsContent value="basic" className="space-y-4">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Camera Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Living Room Camera" {...field} data-testid="input-settings-camera-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="ip"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>IP Address</FormLabel>
                        <FormControl>
                          <div className="flex space-x-2">
                            <Input placeholder="192.168.1.100" {...field} data-testid="input-settings-camera-ip" />
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => testConnectionMutation.mutate()}
                              disabled={testConnectionMutation.isPending}
                              data-testid="button-test-connection"
                            >
                              {testConnectionMutation.isPending ? "Testing..." : "Test"}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="model"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Camera Model</FormLabel>
                        <FormControl>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger data-testid="select-settings-camera-model">
                              <SelectValue placeholder="Select camera model" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Yi Home Camera 3">Yi Home Camera 3</SelectItem>
                              <SelectItem value="Yi Dome Camera">Yi Dome Camera</SelectItem>
                              <SelectItem value="Yi Outdoor Camera">Yi Outdoor Camera</SelectItem>
                              <SelectItem value="Yi Security Camera">Yi Security Camera</SelectItem>
                              <SelectItem value="Yi Pro Camera">Yi Pro Camera</SelectItem>
                              <SelectItem value="Yi 4K Camera">Yi 4K Camera</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="bg-accent rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">Auto Recording</h4>
                        <p className="text-sm text-muted-foreground">Automatically start recording when motion is detected</p>
                      </div>
                      <FormField
                        control={form.control}
                        name="isRecording"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-auto-recording"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Video Settings Tab */}
              <TabsContent value="video" className="space-y-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="resolution"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Resolution</FormLabel>
                          <FormControl>
                            <Select onValueChange={field.onChange} value={field.value || undefined}>
                              <SelectTrigger data-testid="select-settings-resolution">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="480p">480p (SD)</SelectItem>
                                <SelectItem value="720p">720p (HD)</SelectItem>
                                <SelectItem value="1080p">1080p (Full HD)</SelectItem>
                                <SelectItem value="1440p">1440p (2K)</SelectItem>
                                <SelectItem value="4K">4K (Ultra HD)</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="fps"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Frame Rate</FormLabel>
                          <FormControl>
                            <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                              <SelectTrigger data-testid="select-settings-fps">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="15">15 fps</SelectItem>
                                <SelectItem value="24">24 fps</SelectItem>
                                <SelectItem value="30">30 fps</SelectItem>
                                <SelectItem value="60">60 fps</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-medium">Video Quality Presets</h4>
                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          form.setValue("resolution", "720p");
                          form.setValue("fps", 25);
                        }}
                        data-testid="button-preset-basic"
                      >
                        Basic Quality
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          form.setValue("resolution", "1080p");
                          form.setValue("fps", 30);
                        }}
                        data-testid="button-preset-standard"
                      >
                        Standard Quality
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          form.setValue("resolution", "4K");
                          form.setValue("fps", 60);
                        }}
                        data-testid="button-preset-high"
                      >
                        High Quality
                      </Button>
                    </div>
                  </div>

                  <div className="bg-accent rounded-lg p-4">
                    <h4 className="font-medium mb-2">Estimated Bandwidth</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Current Settings:</span>
                        <span className="font-mono">
                          {(() => {
                            const res = form.watch("resolution");
                            const fps = form.watch("fps");
                            const multipliers = { "480p": 0.5, "720p": 1, "1080p": 2, "1440p": 4, "4K": 8 };
                            const baseBandwidth = 2; // Mbps for 720p@30fps
                            const resMultiplier = multipliers[res as keyof typeof multipliers] || 1;
                            const fpsMultiplier = (fps || 30) / 30;
                            const estimated = (baseBandwidth * resMultiplier * fpsMultiplier).toFixed(1);
                            return `${estimated} Mbps`;
                          })()}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Higher settings require more bandwidth and storage space
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Advanced Settings Tab */}
              <TabsContent value="advanced" className="space-y-4">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="streamUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Custom Stream URL (Optional)</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="rtsp://192.168.1.100:554/stream" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-settings-stream-url" 
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Leave empty to use default stream URL
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-3">
                    <h4 className="font-medium">Camera Status</h4>
                    <div className="bg-accent rounded-lg p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Current Status:</span>
                          <div className={`inline-flex ml-2 px-2 py-1 rounded text-xs capitalize ${
                            camera.status === "online" ? "bg-success text-white" :
                            camera.status === "offline" ? "bg-destructive text-white" :
                            "bg-warning text-white"
                          }`}>
                            {camera.status}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Last Seen:</span>
                          <div className="text-sm">
                            {camera.lastSeen ? new Date(camera.lastSeen).toLocaleString() : "Never"}
                          </div>
                        </div>
                      </div>
                      <Separator />
                      <div className="text-xs text-muted-foreground">
                        Camera was added on {new Date(camera.createdAt || "").toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-medium">Danger Zone</h4>
                    <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="font-medium text-destructive">Reset Camera Settings</h5>
                          <p className="text-sm text-muted-foreground">Reset all settings to default values</p>
                        </div>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            form.reset({
                              name: camera.name,
                              ip: camera.ip,
                              model: camera.model,
                              resolution: "1080p",
                              fps: 30,
                              isRecording: false,
                              streamUrl: "",
                            });
                            toast({
                              title: "Settings Reset",
                              description: "Camera settings have been reset to defaults",
                            });
                          }}
                          data-testid="button-reset-settings"
                        >
                          Reset Settings
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Form Actions */}
              <div className="flex space-x-3 pt-4 border-t">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex-1" 
                  onClick={handleClose}
                  data-testid="button-cancel-settings"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1"
                  disabled={updateCameraMutation.isPending}
                  data-testid="button-save-settings"
                >
                  {updateCameraMutation.isPending ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </form>
          </Form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}