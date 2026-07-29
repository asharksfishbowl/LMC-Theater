PRAGMA foreign_keys=OFF;
--> statement-breakpoint
CREATE TABLE `session_movies_new` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`provider` text NOT NULL,
	`external_id` text NOT NULL,
	`title` text NOT NULL,
	`poster_path` text,
	`overview` text,
	`trailer_youtube_key` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `sessions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `session_movies_new` (`id`, `session_id`, `provider`, `external_id`, `title`, `poster_path`, `overview`, `trailer_youtube_key`, `sort_order`)
SELECT `id`, `session_id`, 'tmdb', CAST(`tmdb_id` AS text), `title`, `poster_path`, `overview`, `trailer_youtube_key`, `sort_order` FROM `session_movies`;
--> statement-breakpoint
DROP TABLE `session_movies`;
--> statement-breakpoint
ALTER TABLE `session_movies_new` RENAME TO `session_movies`;
--> statement-breakpoint
CREATE UNIQUE INDEX `session_movies_provider_external_idx` ON `session_movies` (`session_id`,`provider`,`external_id`);
--> statement-breakpoint
PRAGMA foreign_keys=ON;
