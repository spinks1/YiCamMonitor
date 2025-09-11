import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const cameras = pgTable("cameras", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  ip: text("ip").notNull(),
  model: text("model").notNull(),
  status: text("status").notNull().default("offline"), // online, offline, reconnecting
  isRecording: boolean("is_recording").notNull().default(false),
  streamUrl: text("stream_url"),
  resolution: text("resolution").default("1080p"),
  fps: integer("fps").default(30),
  createdAt: timestamp("created_at").default(sql`now()`),
  lastSeen: timestamp("last_seen"),
});

export const insertCameraSchema = createInsertSchema(cameras).omit({
  id: true,
  createdAt: true,
});

export const updateCameraSchema = createInsertSchema(cameras).omit({
  id: true,
  createdAt: true,
}).partial();

export type InsertCamera = z.infer<typeof insertCameraSchema>;
export type UpdateCamera = z.infer<typeof updateCameraSchema>;
export type Camera = typeof cameras.$inferSelect;

// WebSocket message types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("camera_status"),
    cameraId: z.string(),
    status: z.enum(["online", "offline", "reconnecting"]),
    timestamp: z.string(),
  }),
  z.object({
    type: z.literal("camera_discovered"),
    camera: z.object({
      ip: z.string(),
      model: z.string(),
      name: z.string().optional(),
    }),
  }),
  z.object({
    type: z.literal("recording_status"),
    cameraId: z.string(),
    isRecording: z.boolean(),
  }),
  z.object({
    type: z.literal("discovery_started"),
  }),
  z.object({
    type: z.literal("discovery_completed"),
    camerasFound: z.number(),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;
