import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, bigint } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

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

// Recordings table for storing video recordings
export const recordings = pgTable("recordings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cameraId: varchar("camera_id").notNull().references(() => cameras.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  duration: integer("duration"), // in seconds
  fileSize: bigint("file_size", { mode: "number" }), // in bytes
  status: text("status").notNull().default("recording"), // recording, completed, failed
  thumbnailUrl: text("thumbnail_url"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

// Motion detection events
export const motionEvents = pgTable("motion_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cameraId: varchar("camera_id").notNull().references(() => cameras.id, { onDelete: "cascade" }),
  recordingId: varchar("recording_id").references(() => recordings.id, { onDelete: "set null" }),
  confidence: integer("confidence").notNull(), // 0-100
  detectedAt: timestamp("detected_at").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  boundingBox: text("bounding_box"), // JSON string with coordinates
  createdAt: timestamp("created_at").default(sql`now()`),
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

// Recording schemas
export const insertRecordingSchema = createInsertSchema(recordings).omit({
  id: true,
  createdAt: true,
}).extend({
  startTime: z.coerce.date(),
  endTime: z.coerce.date().optional(),
});

export const updateRecordingSchema = createInsertSchema(recordings).omit({
  id: true,
  createdAt: true,
}).extend({
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
}).partial();

export type InsertRecording = z.infer<typeof insertRecordingSchema>;
export type UpdateRecording = z.infer<typeof updateRecordingSchema>;
export type Recording = typeof recordings.$inferSelect;

// Motion event schemas
export const insertMotionEventSchema = createInsertSchema(motionEvents).omit({
  id: true,
  createdAt: true,
}).extend({
  detectedAt: z.coerce.date(),
});

export type InsertMotionEvent = z.infer<typeof insertMotionEventSchema>;
export type MotionEvent = typeof motionEvents.$inferSelect;

// Relations
export const camerasRelations = relations(cameras, ({ many }) => ({
  recordings: many(recordings),
  motionEvents: many(motionEvents),
}));

export const recordingsRelations = relations(recordings, ({ one, many }) => ({
  camera: one(cameras, {
    fields: [recordings.cameraId],
    references: [cameras.id],
  }),
  motionEvents: many(motionEvents),
}));

export const motionEventsRelations = relations(motionEvents, ({ one }) => ({
  camera: one(cameras, {
    fields: [motionEvents.cameraId],
    references: [cameras.id],
  }),
  recording: one(recordings, {
    fields: [motionEvents.recordingId],
    references: [recordings.id],
  }),
}));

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
  z.object({
    type: z.literal("recording_started"),
    cameraId: z.string(),
    recordingId: z.string(),
  }),
  z.object({
    type: z.literal("recording_stopped"),
    cameraId: z.string(),
    recordingId: z.string(),
    duration: z.number(),
  }),
  z.object({
    type: z.literal("motion_detected"),
    cameraId: z.string(),
    eventId: z.string(),
    confidence: z.number(),
    thumbnailUrl: z.string().optional(),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;
