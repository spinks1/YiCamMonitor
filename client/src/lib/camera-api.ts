import { apiRequest } from "./queryClient";
import type { Camera, InsertCamera, UpdateCamera } from "@shared/schema";

export const cameraApi = {
  getCameras: (): Promise<Camera[]> =>
    fetch("/api/cameras").then(res => res.json()),

  getCamera: (id: string): Promise<Camera> =>
    fetch(`/api/cameras/${id}`).then(res => res.json()),

  createCamera: (camera: InsertCamera): Promise<Camera> =>
    apiRequest("POST", "/api/cameras", camera).then(res => res.json()),

  updateCamera: (id: string, updates: UpdateCamera): Promise<Camera> =>
    apiRequest("PATCH", `/api/cameras/${id}`, updates).then(res => res.json()),

  deleteCamera: (id: string): Promise<void> =>
    apiRequest("DELETE", `/api/cameras/${id}`).then(() => {}),

  startDiscovery: (): Promise<{ message: string }> =>
    apiRequest("POST", "/api/cameras/discover").then(res => res.json()),

  startStream: (id: string): Promise<{ message: string; camera: Camera }> =>
    apiRequest("POST", `/api/cameras/${id}/start-stream`).then(res => res.json()),

  stopStream: (id: string): Promise<{ message: string; camera: Camera }> =>
    apiRequest("POST", `/api/cameras/${id}/stop-stream`).then(res => res.json()),

  toggleRecording: (id: string): Promise<{ message: string; camera: Camera }> =>
    apiRequest("POST", `/api/cameras/${id}/toggle-recording`).then(res => res.json()),
};
