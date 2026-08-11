-- ============================================================
-- AI Interview Coach — New Database Tables
-- Run this script manually in MySQL after deployment
-- All existing tables (users, sessions, daily_challenges, otp_tokens) are UNTOUCHED
-- ============================================================

-- 1. Extended user profile
CREATE TABLE IF NOT EXISTS user_profiles (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id         BIGINT UNIQUE NOT NULL,
    target_role     VARCHAR(100),
    experience_level VARCHAR(20) DEFAULT 'fresher',
    target_companies TEXT,
    skills          TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_up_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 2. Resume uploads
CREATE TABLE IF NOT EXISTS resume_metadata (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id         BIGINT NOT NULL,
    file_name       VARCHAR(255),
    file_path       VARCHAR(500),
    parsed_text     LONGTEXT,
    skills_json     TEXT,
    projects_json   TEXT,
    is_active       BOOLEAN DEFAULT TRUE,
    vector_ids      TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Job descriptions
CREATE TABLE IF NOT EXISTS job_descriptions (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id         BIGINT NOT NULL,
    title           VARCHAR(200),
    company         VARCHAR(100),
    source_text     LONGTEXT,
    skills_required TEXT,
    responsibilities TEXT,
    vector_ids      TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_jd_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. AI interview sessions (extends existing sessions)
CREATE TABLE IF NOT EXISTS ai_interview_sessions (
    id                  BIGINT PRIMARY KEY AUTO_INCREMENT,
    session_id          BIGINT,
    user_id             BIGINT NOT NULL,
    session_type        VARCHAR(50) NOT NULL,
    company             VARCHAR(100),
    resume_id           BIGINT,
    jd_id               BIGINT,
    questions_json      LONGTEXT,
    answers_json        LONGTEXT,
    overall_score       DECIMAL(4,2),
    hire_recommendation VARCHAR(20),
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ais_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ais_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL,
    CONSTRAINT fk_ais_resume FOREIGN KEY (resume_id) REFERENCES resume_metadata(id) ON DELETE SET NULL,
    CONSTRAINT fk_ais_jd FOREIGN KEY (jd_id) REFERENCES job_descriptions(id) ON DELETE SET NULL
);

-- 5. Per-question feedback
CREATE TABLE IF NOT EXISTS session_feedback (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    ai_session_id   BIGINT NOT NULL,
    question_index  INT,
    question_text   TEXT,
    topic           VARCHAR(100),
    answer_text     TEXT,
    score           INT,
    verdict         VARCHAR(20),
    feedback_text   TEXT,
    ideal_answer    TEXT,
    comm_score      INT,
    technical_score INT,
    star_score      INT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sf_session FOREIGN KEY (ai_session_id) REFERENCES ai_interview_sessions(id) ON DELETE CASCADE
);

-- 6. Weak topics per user
CREATE TABLE IF NOT EXISTS weak_topics (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id         BIGINT NOT NULL,
    topic           VARCHAR(100) NOT NULL,
    attempt_count   INT DEFAULT 0,
    total_score     INT DEFAULT 0,
    avg_score       DECIMAL(4,2),
    last_attempted  DATETIME,
    UNIQUE KEY uq_user_topic (user_id, topic),
    CONSTRAINT fk_wt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 7. Learning roadmaps
CREATE TABLE IF NOT EXISTS learning_roadmap (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id         BIGINT NOT NULL,
    generated_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    weekly_plan     LONGTEXT,
    daily_plan      LONGTEXT,
    focus_topics    TEXT,
    leetcode_recs   TEXT,
    expires_at      DATETIME,
    CONSTRAINT fk_lr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. Analytics snapshots
CREATE TABLE IF NOT EXISTS analytics_snapshots (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id         BIGINT NOT NULL,
    snapshot_date   DATE NOT NULL,
    total_sessions  INT DEFAULT 0,
    avg_score       DECIMAL(4,2),
    topic_scores    TEXT,
    company_scores  TEXT,
    improvement     DECIMAL(4,2),
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_date (user_id, snapshot_date),
    CONSTRAINT fk_as_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 9. Document sources (RAG tracking)
CREATE TABLE IF NOT EXISTS document_sources (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    source_type     VARCHAR(50),
    source_name     VARCHAR(200),
    vector_ids      TEXT,
    last_ingested   DATETIME,
    version         INT DEFAULT 1,
    is_active       BOOLEAN DEFAULT TRUE
);

-- 10. Interview reports
CREATE TABLE IF NOT EXISTS interview_reports (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id         BIGINT NOT NULL,
    ai_session_id   BIGINT,
    report_json     LONGTEXT,
    pdf_path        VARCHAR(500),
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ir_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ir_session FOREIGN KEY (ai_session_id) REFERENCES ai_interview_sessions(id) ON DELETE SET NULL
);

-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_ais_user ON ai_interview_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ais_type ON ai_interview_sessions(session_type);
CREATE INDEX IF NOT EXISTS idx_ais_company ON ai_interview_sessions(company);
CREATE INDEX IF NOT EXISTS idx_sf_session ON session_feedback(ai_session_id);
CREATE INDEX IF NOT EXISTS idx_wt_user ON weak_topics(user_id);
CREATE INDEX IF NOT EXISTS idx_as_user_date ON analytics_snapshots(user_id, snapshot_date);
CREATE INDEX IF NOT EXISTS idx_rm_user ON resume_metadata(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_jd_user ON job_descriptions(user_id);
