-- Enable HTTP requests from PostgreSQL.
-- Required by scheduled Shotgun and SoundCloud Edge Function calls.

CREATE EXTENSION IF NOT EXISTS pg_net;
