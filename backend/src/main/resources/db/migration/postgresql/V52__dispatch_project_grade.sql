-- 案件等級（SSS / SS / S / A / B / C）
ALTER TABLE dispatch_project
    ADD COLUMN IF NOT EXISTS project_grade TEXT;

COMMENT ON COLUMN dispatch_project.project_grade IS '案件等級: SSS, SS, S, A, B, C';
