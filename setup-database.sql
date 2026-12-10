-- =========================================================================
-- DiaTracker PostgreSQL Database Setup Script
-- =========================================================================
-- Instructions: 
-- 1. Connect to your PostgreSQL instance (e.g. `psql -U postgres`)
-- 2. If you haven't created a database yet, run: CREATE DATABASE diatracker;
-- 3. Connect to the database: \c diatracker;
-- 4. Run this script to generate all required tables and constraints.
-- =========================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create Enum for User Roles
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'beta_tester', 'user');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =========================================
-- 1. USERS TABLE
-- =========================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(15) UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'user',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT email_or_phone_required CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

-- =========================================
-- 2. REPORTS TABLE
-- =========================================
CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_email VARCHAR(255),
    patient_id VARCHAR(255),
    
    -- Form data stored as JSONB for dynamic schema support
    form_data JSONB NOT NULL,
    
    -- Report text data
    summary TEXT NOT NULL,
    recommendations TEXT NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Calculated fields
    bmi NUMERIC(5, 2) NOT NULL,
    bmi_category VARCHAR(100) NOT NULL,
    
    -- Therapeutic inertia factors (Arrays of strings)
    patient_related_factors TEXT[] DEFAULT '{}',
    provider_related_factors TEXT[] DEFAULT '{}',
    healthcare_related_factors TEXT[] DEFAULT '{}',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- 3. INDEXES FOR PERFORMANCE
-- =========================================
CREATE INDEX IF NOT EXISTS idx_reports_user_id ON reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_user_email ON reports(user_email);
CREATE INDEX IF NOT EXISTS idx_reports_patient_id ON reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at DESC);

-- =========================================
-- 4. TRIGGERS FOR UPDATED_AT
-- =========================================
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_users_modtime ON users;
CREATE TRIGGER update_users_modtime
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

DROP TRIGGER IF EXISTS update_reports_modtime ON reports;
CREATE TRIGGER update_reports_modtime
    BEFORE UPDATE ON reports
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- =========================================
-- 5. WEARABLE HEALTH CONNECT SYNC TABLES
-- =========================================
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

CREATE TABLE IF NOT EXISTS exercise_sessions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    summary_id          UUID NOT NULL REFERENCES daily_health_summaries(id) ON DELETE CASCADE,
    activity_type       TEXT NOT NULL,
    start_time          TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time            TIMESTAMP WITH TIME ZONE NOT NULL,
    duration_minutes    BIGINT NOT NULL,
    source_package      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS heart_rate_samples (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    summary_id          UUID NOT NULL REFERENCES daily_health_summaries(id) ON DELETE CASCADE,
    recorded_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    beats_per_minute    BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wearable_links_user_id ON wearable_member_links(user_id);
CREATE INDEX IF NOT EXISTS idx_wearable_links_user_member ON wearable_member_links(user_id, member_key);
CREATE INDEX IF NOT EXISTS idx_daily_summaries_user_date ON daily_health_summaries(user_id, sync_date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_summaries_user_member_date ON daily_health_summaries(user_id, member_key, sync_date DESC);
CREATE INDEX IF NOT EXISTS idx_exercise_sessions_summary ON exercise_sessions(summary_id);
CREATE INDEX IF NOT EXISTS idx_hr_samples_summary_time ON heart_rate_samples(summary_id, recorded_at);

DROP TRIGGER IF EXISTS update_wearable_member_links_modtime ON wearable_member_links;
CREATE TRIGGER update_wearable_member_links_modtime
    BEFORE UPDATE ON wearable_member_links
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- =========================================================================
-- SETUP COMPLETE
-- Connection string format: postgresql://<username>:<password>@<host>:<port>/diatracker
-- =========================================================================
