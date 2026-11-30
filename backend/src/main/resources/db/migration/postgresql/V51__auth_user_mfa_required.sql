-- 管理者がユーザー単位で 2FA 必須を設定するフラグ（totp_enabled とは独立）
ALTER TABLE auth_user ADD COLUMN IF NOT EXISTS mfa_required SMALLINT NOT NULL DEFAULT 0;

-- 既存 ADMIN は従来どおりログイン時に 2FA 必須
UPDATE auth_user u
SET mfa_required = 1
WHERE EXISTS (
    SELECT 1 FROM auth_user_role r
    WHERE r.user_id = u.id AND r.role = 'ADMIN'
);
