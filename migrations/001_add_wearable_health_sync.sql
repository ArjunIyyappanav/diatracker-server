-- =========================================================================
-- DiaTracker Migration 001: Wearable Health Connect Sync & Member Linking
-- =========================================================================
-- Safe to run on an existing DiaTracker PostgreSQL database (idempotent).
-- Run via: psql "$DATABASE_URL" -f migrations/001_add_wearable_health_sync.sql
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Maps each wearable device (phone install) under an account to a specific family member
CREATE TABLE IF NOT EXISTS wearable_member_links (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_id       VARCHAR(128) NOT NULL DEFAULT 'default',
    device_label    VARCHAR(255) NOT NULL DEFAULT 'Health Connect Wearable',
    member_key      VARCHAR(255) NOT NULL DEFAULT '',
    member_name     VARCHAR(255) NOT NULL DEFAULT '',
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, device_id)
);

-- 2. Daily synced summaries from the ICMR Android Wearable Sync app
CREATE TABLE IF NOT EXISTS daily_health_summaries (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_email              VARCHAR(255) NOT NULL,
    device_id               VARCHAR(128) NOT NULL DEFAULT 'default',
    member_key              VARCHAR(255) NOT NULL DEFAULT '',
    member_name             VARCHAR(255) NOT NULL DEFAULT '',
    sync_date               DATE NOT NULL,
    device_source           TEXT NOT NULL,
    total_steps             BIGINT NOT NULL DEFAULT 0,
    total_exercise_minutes  BIGINT NOT NULL DEFAULT 0,
    exercise_session_count  INTEGER NOT NULL DEFAULT 0,
    avg_heart_rate_bpm      DOUBLE PRECISION,
    max_heart_rate_bpm      BIGINT,
    min_heart_rate_bpm      BIGINT,
    captured_at             TIMESTAMP WITH TIME ZONE NOT NULL,
    synced_at               TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, device_id, sync_date)
);

-- 3. Individual exercise sessions captured per daily summary
CREATE TABLE IF NOT EXISTS exercise_sessions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    summary_id          UUID NOT NULL REFERENCES daily_health_summaries(id) ON DELETE CASCADE,
    activity_type       TEXT NOT NULL,
    start_time          TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time            TIMESTAMP WITH TIME ZONE NOT NULL,
    duration_minutes    BIGINT NOT NULL,
    source_package      TEXT NOT NULL
);

-- 4. Heart rate samples captured per daily summary
CREATE TABLE IF NOT EXISTS heart_rate_samples (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    summary_id          UUID NOT NULL REFERENCES daily_health_summaries(id) ON DELETE CASCADE,
    recorded_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    beats_per_minute    BIGINT NOT NULL
);

-- 5. Indexes for dashboard, member filtering, and cumulative PDF queries
CREATE INDEX IF NOT EXISTS idx_wearable_links_user_id
    ON wearable_member_links (user_id);

CREATE INDEX IF NOT EXISTS idx_wearable_links_user_member
    ON wearable_member_links (user_id, member_key);

CREATE INDEX IF NOT EXISTS idx_daily_summaries_user_date
    ON daily_health_summaries (user_id, sync_date DESC);

CREATE INDEX IF NOT EXISTS idx_daily_summaries_user_member_date
    ON daily_health_summaries (user_id, member_key, sync_date DESC);

CREATE INDEX IF NOT EXISTS idx_exercise_sessions_summary
    ON exercise_sessions (summary_id);

CREATE INDEX IF NOT EXISTS idx_hr_samples_summary_time
    ON heart_rate_samples (summary_id, recorded_at);

-- 6. Auto-update updated_at trigger on wearable_member_links
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_wearable_member_links_modtime ON wearable_member_links;
CREATE TRIGGER update_wearable_member_links_modtime
    BEFORE UPDATE ON wearable_member_links
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();
