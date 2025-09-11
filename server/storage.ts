import { type Camera, type InsertCamera, type UpdateCamera, cameras, recordings, motionEvents, type Recording, type InsertRecording, type UpdateRecording, type MotionEvent, type InsertMotionEvent } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Camera methods
  getCamera(id: string): Promise<Camera | undefined>;
  getCameraByIp(ip: string): Promise<Camera | undefined>;
  getCameras(): Promise<Camera[]>;
  createCamera(camera: InsertCamera): Promise<Camera>;
  updateCamera(id: string, updates: UpdateCamera): Promise<Camera | undefined>;
  deleteCamera(id: string): Promise<boolean>;
  
  // Recording methods
  getRecording(id: string): Promise<Recording | undefined>;
  getRecordingsByCamera(cameraId: string): Promise<Recording[]>;
  createRecording(recording: InsertRecording): Promise<Recording>;
  updateRecording(id: string, updates: UpdateRecording): Promise<Recording | undefined>;
  deleteRecording(id: string): Promise<boolean>;
  
  // Motion event methods
  getMotionEvent(id: string): Promise<MotionEvent | undefined>;
  getMotionEventsByCamera(cameraId: string): Promise<MotionEvent[]>;
  createMotionEvent(event: InsertMotionEvent): Promise<MotionEvent>;
}

export class DatabaseStorage implements IStorage {
  async getCamera(id: string): Promise<Camera | undefined> {
    const [camera] = await db.select().from(cameras).where(eq(cameras.id, id));
    return camera || undefined;
  }

  async getCameraByIp(ip: string): Promise<Camera | undefined> {
    const [camera] = await db.select().from(cameras).where(eq(cameras.ip, ip));
    return camera || undefined;
  }

  async getCameras(): Promise<Camera[]> {
    return await db.select().from(cameras);
  }

  async createCamera(insertCamera: InsertCamera): Promise<Camera> {
    const [camera] = await db
      .insert(cameras)
      .values(insertCamera)
      .returning();
    return camera;
  }

  async updateCamera(id: string, updates: UpdateCamera): Promise<Camera | undefined> {
    const [camera] = await db
      .update(cameras)
      .set({
        ...updates,
        lastSeen: updates.status === "online" ? new Date() : undefined,
      })
      .where(eq(cameras.id, id))
      .returning();
    return camera || undefined;
  }

  async deleteCamera(id: string): Promise<boolean> {
    const result = await db.delete(cameras).where(eq(cameras.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Recording methods
  async getRecording(id: string): Promise<Recording | undefined> {
    const [recording] = await db.select().from(recordings).where(eq(recordings.id, id));
    return recording || undefined;
  }

  async getRecordingsByCamera(cameraId: string): Promise<Recording[]> {
    return await db.select().from(recordings)
      .where(eq(recordings.cameraId, cameraId))
      .orderBy(desc(recordings.startTime));
  }

  async createRecording(recording: InsertRecording): Promise<Recording> {
    const [newRecording] = await db
      .insert(recordings)
      .values(recording)
      .returning();
    return newRecording;
  }

  async updateRecording(id: string, updates: UpdateRecording): Promise<Recording | undefined> {
    const [recording] = await db
      .update(recordings)
      .set(updates)
      .where(eq(recordings.id, id))
      .returning();
    return recording || undefined;
  }

  async deleteRecording(id: string): Promise<boolean> {
    const result = await db.delete(recordings).where(eq(recordings.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Motion event methods
  async getMotionEvent(id: string): Promise<MotionEvent | undefined> {
    const [event] = await db.select().from(motionEvents).where(eq(motionEvents.id, id));
    return event || undefined;
  }

  async getMotionEventsByCamera(cameraId: string): Promise<MotionEvent[]> {
    return await db.select().from(motionEvents)
      .where(eq(motionEvents.cameraId, cameraId))
      .orderBy(desc(motionEvents.detectedAt));
  }

  async createMotionEvent(event: InsertMotionEvent): Promise<MotionEvent> {
    const [newEvent] = await db
      .insert(motionEvents)
      .values(event)
      .returning();
    return newEvent;
  }
}

export const storage = new DatabaseStorage();
