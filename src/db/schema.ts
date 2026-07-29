import { sql } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  status: text("status", {
    enum: ["draft", "open", "closed", "scheduled"],
  })
    .notNull()
    .default("draft"),
  viewerCount: integer("viewer_count").notNull().default(5),
  votingOpensAt: text("voting_opens_at"),
  votingClosesAt: text("voting_closes_at"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const sessionMovies = sqliteTable(
  "session_movies",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    provider: text("provider", {
      enum: ["manual", "amazon", "tmdb"],
    }).notNull(),
    externalId: text("external_id").notNull(),
    title: text("title").notNull(),
    posterPath: text("poster_path"),
    overview: text("overview"),
    trailerYoutubeKey: text("trailer_youtube_key"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("session_movies_provider_external_idx").on(
      table.sessionId,
      table.provider,
      table.externalId,
    ),
  ],
);

export const votes = sqliteTable(
  "votes",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    voterId: text("voter_id").notNull(),
    sessionMovieId: text("session_movie_id")
      .notNull()
      .references(() => sessionMovies.id, { onDelete: "cascade" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("votes_session_voter_movie_idx").on(
      table.sessionId,
      table.voterId,
      table.sessionMovieId,
    ),
  ],
);

export const voterTokens = sqliteTable("voter_tokens", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  voterId: text("voter_id"),
  usedAt: text("used_at"),
});

export const showtimeSlots = sqliteTable("showtime_slots", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  startsAt: text("starts_at").notNull(),
  label: text("label").notNull(),
});

export const scheduledResults = sqliteTable("scheduled_results", {
  sessionId: text("session_id")
    .primaryKey()
    .references(() => sessions.id, { onDelete: "cascade" }),
  winningMovieId: text("winning_movie_id")
    .notNull()
    .references(() => sessionMovies.id),
  showtimeSlotId: text("showtime_slot_id")
    .notNull()
    .references(() => showtimeSlots.id),
});
