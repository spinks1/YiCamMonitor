import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertCameraSchema, updateCameraSchema, type WSMessage } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Camera API routes
  app.get("/api/cameras", async (req, res) => {
    try {
      const cameras = await storage.getCameras();
      res.json(cameras);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cameras" });
    }
  });

  app.get("/api/cameras/:id", async (req, res) => {
    try {
      const camera = await storage.getCamera(req.params.id);
      if (!camera) {
        return res.status(404).json({ message: "Camera not found" });
      }
      res.json(camera);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch camera" });
    }
  });

  app.post("/api/cameras", async (req, res) => {
    try {
      const validatedData = insertCameraSchema.parse(req.body);
      
      // Check if camera with IP already exists
      const existingCamera = await storage.getCameraByIp(validatedData.ip);
      if (existingCamera) {
        return res.status(409).json({ message: "Camera with this IP already exists" });
      }

      const camera = await storage.createCamera(validatedData);
      
      // Broadcast camera addition to WebSocket clients
      broadcastToClients(wss, {
        type: "camera_status",
        cameraId: camera.id,
        status: camera.status as "online" | "offline" | "reconnecting",
        timestamp: new Date().toISOString(),
      });

      res.status(201).json(camera);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid camera data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create camera" });
    }
  });

  app.patch("/api/cameras/:id", async (req, res) => {
    try {
      const validatedData = updateCameraSchema.parse(req.body);
      const camera = await storage.updateCamera(req.params.id, validatedData);
      
      if (!camera) {
        return res.status(404).json({ message: "Camera not found" });
      }

      // Broadcast camera update to WebSocket clients
      if (validatedData.status) {
        broadcastToClients(wss, {
          type: "camera_status",
          cameraId: camera.id,
          status: camera.status as "online" | "offline" | "reconnecting",
          timestamp: new Date().toISOString(),
        });
      }

      if (validatedData.isRecording !== undefined) {
        broadcastToClients(wss, {
          type: "recording_status",
          cameraId: camera.id,
          isRecording: camera.isRecording,
        });
      }

      res.json(camera);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update camera" });
    }
  });

  app.delete("/api/cameras/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteCamera(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Camera not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete camera" });
    }
  });

  // Camera discovery endpoint
  app.post("/api/cameras/discover", async (req, res) => {
    try {
      // Broadcast discovery started
      broadcastToClients(wss, {
        type: "discovery_started",
      });

      // Simulate camera discovery
      setTimeout(() => {
        const discoveredCameras = [
          { ip: "192.168.1.105", model: "Yi Home Camera 3", name: "Discovered Camera 1" },
          { ip: "192.168.1.106", model: "Yi Dome Camera", name: "Discovered Camera 2" },
        ];

        discoveredCameras.forEach(camera => {
          broadcastToClients(wss, {
            type: "camera_discovered",
            camera,
          });
        });

        broadcastToClients(wss, {
          type: "discovery_completed",
          camerasFound: discoveredCameras.length,
        });
      }, 2000);

      res.json({ message: "Discovery started" });
    } catch (error) {
      res.status(500).json({ message: "Failed to start discovery" });
    }
  });

  // Camera control endpoints
  app.post("/api/cameras/:id/start-stream", async (req, res) => {
    try {
      const camera = await storage.updateCamera(req.params.id, { status: "online" });
      if (!camera) {
        return res.status(404).json({ message: "Camera not found" });
      }
      res.json({ message: "Stream started", camera });
    } catch (error) {
      res.status(500).json({ message: "Failed to start stream" });
    }
  });

  app.post("/api/cameras/:id/stop-stream", async (req, res) => {
    try {
      const camera = await storage.updateCamera(req.params.id, { status: "offline" });
      if (!camera) {
        return res.status(404).json({ message: "Camera not found" });
      }
      res.json({ message: "Stream stopped", camera });
    } catch (error) {
      res.status(500).json({ message: "Failed to stop stream" });
    }
  });

  app.post("/api/cameras/:id/toggle-recording", async (req, res) => {
    try {
      const camera = await storage.getCamera(req.params.id);
      if (!camera) {
        return res.status(404).json({ message: "Camera not found" });
      }

      const updatedCamera = await storage.updateCamera(req.params.id, { 
        isRecording: !camera.isRecording 
      });

      if (updatedCamera) {
        broadcastToClients(wss, {
          type: "recording_status",
          cameraId: updatedCamera.id,
          isRecording: updatedCamera.isRecording,
        });
      }

      res.json({ message: "Recording toggled", camera: updatedCamera });
    } catch (error) {
      res.status(500).json({ message: "Failed to toggle recording" });
    }
  });

  // WebSocket server setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('Client connected to WebSocket');

    ws.on('message', async (message: string) => {
      try {
        const data = JSON.parse(message);
        console.log('Received WebSocket message:', data);
        
        // Handle different message types if needed
        if (data.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log('Client disconnected from WebSocket');
    });

    // Send initial camera status
    storage.getCameras().then(cameras => {
      cameras.forEach(camera => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: "camera_status",
            cameraId: camera.id,
            status: camera.status,
            timestamp: new Date().toISOString(),
          }));
        }
      });
    });
  });

  // Simulate periodic status updates
  setInterval(async () => {
    const cameras = await storage.getCameras();
    cameras.forEach(async (camera) => {
      // Randomly update camera status for demo purposes
      if (Math.random() < 0.1) { // 10% chance per interval
        const statuses = ["online", "offline", "reconnecting"] as const;
        const newStatus = statuses[Math.floor(Math.random() * statuses.length)];
        
        if (newStatus !== camera.status) {
          await storage.updateCamera(camera.id, { status: newStatus });
          broadcastToClients(wss, {
            type: "camera_status",
            cameraId: camera.id,
            status: newStatus,
            timestamp: new Date().toISOString(),
          });
        }
      }
    });
  }, 10000); // Every 10 seconds

  return httpServer;
}

function broadcastToClients(wss: WebSocketServer, message: WSMessage) {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  });
}
