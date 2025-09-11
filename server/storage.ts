import { type Camera, type InsertCamera, type UpdateCamera, cameras } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getCamera(id: string): Promise<Camera | undefined>;
  getCameraByIp(ip: string): Promise<Camera | undefined>;
  getCameras(): Promise<Camera[]>;
  createCamera(camera: InsertCamera): Promise<Camera>;
  updateCamera(id: string, updates: UpdateCamera): Promise<Camera | undefined>;
  deleteCamera(id: string): Promise<boolean>;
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
}

export const storage = new DatabaseStorage();
