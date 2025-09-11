import { type Camera, type InsertCamera, type UpdateCamera } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getCamera(id: string): Promise<Camera | undefined>;
  getCameraByIp(ip: string): Promise<Camera | undefined>;
  getCameras(): Promise<Camera[]>;
  createCamera(camera: InsertCamera): Promise<Camera>;
  updateCamera(id: string, updates: UpdateCamera): Promise<Camera | undefined>;
  deleteCamera(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private cameras: Map<string, Camera>;

  constructor() {
    this.cameras = new Map();
    
    // Initialize with some sample cameras
    this.initializeSampleData();
  }

  private initializeSampleData() {
    const sampleCameras: Camera[] = [
      {
        id: randomUUID(),
        name: "Living Room",
        ip: "192.168.1.101",
        model: "Yi Home Camera 3",
        status: "online",
        isRecording: true,
        streamUrl: null,
        resolution: "1080p",
        fps: 30,
        createdAt: new Date(),
        lastSeen: new Date(),
      },
      {
        id: randomUUID(),
        name: "Kitchen",
        ip: "192.168.1.102",
        model: "Yi Home Camera 3",
        status: "online",
        isRecording: false,
        streamUrl: null,
        resolution: "720p",
        fps: 25,
        createdAt: new Date(),
        lastSeen: new Date(),
      },
      {
        id: randomUUID(),
        name: "Bedroom",
        ip: "192.168.1.103",
        model: "Yi Dome Camera",
        status: "reconnecting",
        isRecording: false,
        streamUrl: null,
        resolution: "1080p",
        fps: 30,
        createdAt: new Date(),
        lastSeen: new Date(Date.now() - 300000), // 5 minutes ago
      },
      {
        id: randomUUID(),
        name: "Garage",
        ip: "192.168.1.104",
        model: "Yi Outdoor Camera",
        status: "offline",
        isRecording: false,
        streamUrl: null,
        resolution: "1080p",
        fps: 30,
        createdAt: new Date(),
        lastSeen: new Date(Date.now() - 3600000), // 1 hour ago
      },
    ];

    sampleCameras.forEach(camera => {
      this.cameras.set(camera.id, camera);
    });
  }

  async getCamera(id: string): Promise<Camera | undefined> {
    return this.cameras.get(id);
  }

  async getCameraByIp(ip: string): Promise<Camera | undefined> {
    return Array.from(this.cameras.values()).find(camera => camera.ip === ip);
  }

  async getCameras(): Promise<Camera[]> {
    return Array.from(this.cameras.values());
  }

  async createCamera(insertCamera: InsertCamera): Promise<Camera> {
    const id = randomUUID();
    const camera: Camera = {
      ...insertCamera,
      id,
      createdAt: new Date(),
      lastSeen: insertCamera.status === "online" ? new Date() : null,
    };
    this.cameras.set(id, camera);
    return camera;
  }

  async updateCamera(id: string, updates: UpdateCamera): Promise<Camera | undefined> {
    const camera = this.cameras.get(id);
    if (!camera) return undefined;

    const updatedCamera: Camera = {
      ...camera,
      ...updates,
      lastSeen: updates.status === "online" ? new Date() : camera.lastSeen,
    };
    
    this.cameras.set(id, updatedCamera);
    return updatedCamera;
  }

  async deleteCamera(id: string): Promise<boolean> {
    return this.cameras.delete(id);
  }
}

export const storage = new MemStorage();
