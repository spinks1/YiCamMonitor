import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertCameraSchema } from "@shared/schema";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AddCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const addCameraFormSchema = insertCameraSchema.extend({
  name: z.string().min(1, "Camera name is required"),
  ip: z.string().ip("Please enter a valid IP address"),
  model: z.string().min(1, "Camera model is required"),
});

type AddCameraForm = z.infer<typeof addCameraFormSchema>;

export function AddCameraModal({ isOpen, onClose, onSuccess }: AddCameraModalProps) {
  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const { toast } = useToast();

  const form = useForm<AddCameraForm>({
    resolver: zodResolver(addCameraFormSchema),
    defaultValues: {
      name: "",
      ip: "",
      model: "",
      status: "offline",
      isRecording: false,
      resolution: "1080p",
      fps: 30,
    },
  });

  const addCameraMutation = useMutation({
    mutationFn: (data: AddCameraForm) => apiRequest("POST", "/api/cameras", data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Camera added successfully",
      });
      form.reset();
      onSuccess();
    },
    onError: (error: any) => {
      const message = error?.message || "Failed to add camera";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AddCameraForm) => {
    addCameraMutation.mutate(data);
  };

  const handleClose = () => {
    form.reset();
    setMode("auto");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-full max-w-md mx-4" data-testid="dialog-add-camera">
        <DialogHeader>
          <DialogTitle>Add New Camera</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Discovery Method</label>
            <div className="flex space-x-2">
              <Button
                variant={mode === "auto" ? "default" : "outline"}
                className="flex-1"
                onClick={() => setMode("auto")}
                data-testid="button-auto-discover"
              >
                Auto Discover
              </Button>
              <Button
                variant={mode === "manual" ? "default" : "outline"}
                className="flex-1"
                onClick={() => setMode("manual")}
                data-testid="button-manual-setup"
              >
                Manual Setup
              </Button>
            </div>
          </div>

          {mode === "auto" ? (
            <div className="bg-accent rounded-lg p-4">
              <div className="flex items-center space-x-3 mb-3">
                <div className="animate-spin">
                  <span className="material-icons text-primary">search</span>
                </div>
                <span className="text-sm font-medium">Scanning network...</span>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between bg-card rounded-lg p-3">
                  <div>
                    <div className="font-medium text-sm">Yi Camera (192.168.1.105)</div>
                    <div className="text-xs text-muted-foreground">Yi Home Camera 3</div>
                  </div>
                  <Button 
                    size="sm" 
                    className="px-3 py-1 text-xs"
                    onClick={() => {
                      form.setValue("name", "Yi Camera 105");
                      form.setValue("ip", "192.168.1.105");
                      form.setValue("model", "Yi Home Camera 3");
                      form.setValue("status", "online");
                      setMode("manual");
                    }}
                    data-testid="button-add-discovered-camera-1"
                  >
                    Add
                  </Button>
                </div>
                
                <div className="flex items-center justify-between bg-card rounded-lg p-3">
                  <div>
                    <div className="font-medium text-sm">Yi Camera (192.168.1.106)</div>
                    <div className="text-xs text-muted-foreground">Yi Dome Camera</div>
                  </div>
                  <Button 
                    size="sm" 
                    className="px-3 py-1 text-xs"
                    onClick={() => {
                      form.setValue("name", "Yi Camera 106");
                      form.setValue("ip", "192.168.1.106");
                      form.setValue("model", "Yi Dome Camera");
                      form.setValue("status", "online");
                      setMode("manual");
                    }}
                    data-testid="button-add-discovered-camera-2"
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Camera Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Living Room Camera" {...field} data-testid="input-camera-name" />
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
                        <Input placeholder="192.168.1.100" {...field} data-testid="input-camera-ip" />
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <SelectTrigger data-testid="select-camera-model">
                            <SelectValue placeholder="Select camera model" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Yi Home Camera 3">Yi Home Camera 3</SelectItem>
                            <SelectItem value="Yi Dome Camera">Yi Dome Camera</SelectItem>
                            <SelectItem value="Yi Outdoor Camera">Yi Outdoor Camera</SelectItem>
                            <SelectItem value="Yi Security Camera">Yi Security Camera</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="resolution"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Resolution</FormLabel>
                        <FormControl>
                          <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                            <SelectTrigger data-testid="select-camera-resolution">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="720p">720p</SelectItem>
                              <SelectItem value="1080p">1080p</SelectItem>
                              <SelectItem value="4K">4K</SelectItem>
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
                          <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                            <SelectTrigger data-testid="select-camera-fps">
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

                <div className="flex space-x-3 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="flex-1" 
                    onClick={handleClose}
                    data-testid="button-cancel-add-camera"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1"
                    disabled={addCameraMutation.isPending}
                    data-testid="button-submit-add-camera"
                  >
                    {addCameraMutation.isPending ? "Adding..." : "Add Camera"}
                  </Button>
                </div>
              </form>
            </Form>
          )}

          {mode === "auto" && (
            <div className="flex space-x-3">
              <Button 
                variant="outline" 
                className="flex-1" 
                onClick={handleClose}
                data-testid="button-cancel-discovery"
              >
                Cancel
              </Button>
              <Button 
                className="flex-1"
                onClick={() => setMode("manual")}
                data-testid="button-finish-discovery"
              >
                Manual Setup
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
