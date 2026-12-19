# DB テーブル定義（索引）

| 項目 | 内容 |
|------|------|
| 版 | 2.0 |
| 更新日 | 2026-12-09 |
| RDBMS | PostgreSQL |
| **正本** | `backend/src/main/resources/db/migration/postgresql/`（Flyway） |

本ディレクトリの定義は Flyway SQL と **差異がある場合は Flyway を優先**する。バージョンは適用順序であり、実行時は累積スキーマとなる。

---

## 1. Flyway バージョン一覧（V1〜V51）

| Ver | ファイル | 概要 |
|-----|----------|------|
| V1 | `V1__baseline.sql` | 部門・社員・認証・CRM・案件ワークフロー基盤 |
| V2 | `V2__seed_reference.sql` | 参照データシード |
| V3 | `V3__auth_totp.sql` | `auth_user.totp_*` |
| V4 | `V4__recovery_codes_and_audit.sql` | リカバリーコード・`audit_log` |
| V5 | `V5__file_attachment.sql` | 共有ファイル |
| V6 | `V6__file_attachment_storage_path.sql` | `stored_name` → `storage_path` |
| V7 | `V7__dispatch_client.sql` | 取引先マスタ |
| V8 | `V8__dispatch_client_extended.sql` | 取引先拡張項目 |
| V9 | `V9__accounting_contact_split.sql` | 経理担当分割 |
| V10 | `V10__hr_ops_request.sql` | 人事申請 |
| V11 | `V11__file_attachment_category.sql` | カテゴリ・対象月 |
| V12 | `V12__dispatch_project_optional_skills_price.sql` | 案件スキル任意化・単価 |
| V13 | `V13__employee_salary_payroll_fields.sql` | 給与項目拡張 |
| V14 | `V14__employee_attendance_work_metrics.sql` | 勤怠指標 |
| V15 | `V15__clear_evaluation_without_items.sql` | データ補正 |
| V16 | `V16__employee_attendance_daily_records.sql` | 日次勤怠 |
| V17 | `V17__rename_work_status_kyushoku_to_kyugyo.sql` | 稼働状態ラベル |
| V18 | `V18__employee_monthly_expense.sql` | 月次経費 |
| V19 | `V19__client_internal_contact_employee.sql` | 自社担当に employee 紐付 |
| V20 | `V20__dispatch_project_client_id.sql` | 案件→取引先 FK |
| V21 | `V21__client_event_meeting_client_id.sql` | イベント/議事録→取引先 |
| V22 | `V22__employee_attendance_monthly.sql` | 勤怠月次 PK 変更 |
| V23 | `V23__file_attachment_employee_id.sql` | ファイル→社員 |
| V24 | `V24__dispatch_project_brief_fields.sql` | 案件サマリ項目 |
| V25 | `V25__dispatch_project_period_notes.sql` | `period_notes` |
| V26 | `V26__assignment_and_project_role.sql` | `assignment_role`, `project_role` |
| V27 | `V27__dispatch_project_headcount_unlimited.sql` | 募集人数無制限 |
| V28 | `V28__remove_user_role.sql` | 廃止ロール整理 |
| V29 | `V29__meeting_room_reservation.sql` | 会議室・予約 |
| V30 | `V30__meeting_room_business_hours.sql` | 営業時間カラム調整 |
| V31 | `V31__meeting_room_b_seed.sql` | 会議室 B シード |
| V32 | `V32__meeting_room_name_unique.sql` | 名称 UNIQUE（後にフロア付きへ） |
| V33 | `V33__meeting_room_floor_name_unique.sql` | `idx_meeting_room_floor_name` |
| V34 | `V34__nationality_and_residence_status.sql` | 国籍・在留マスタ |
| V35 | `V35__rename_residence_status_ginanbun.sql` | 在留ラベル |
| V36 | `V36__bp_help_and_notifications.sql` | BP 求援・`app_notification` |
| V37 | `V37__bp_help_referrals.sql` | 臨時候補・`created_by` |
| V38 | `V38__bp_help_referral_interview.sql` | 面談〜採用ステータス拡張 |
| V39 | `V39__department_alesis_sonota.sql` | 部門シード調整 |
| V40 | `V40__auth_user_employee_and_employee_role.sql` | `auth_user.employee_id` |
| V41 | `V41__employee_affiliation_company.sql` | 所属会社・部門複合 UNIQUE |
| V42 | `V42__employee_hr_resignation_date.sql` | 退社日 |
| V43 | `V43__employee_paid_leave_balance.sql` | 有給台帳 |
| V44 | `V44__auth_user_affiliation_company.sql` | ユーザー所属会社 |
| V45 | `V45__employee_optimistic_lock.sql` | `employee.version` |
| V46 | `V46__project_filled_close_remind.sql` | 満員終了リマインド |
| V47 | `V47__auth_user_assignment.sql` | 兼職 `auth_user_assignment` |
| V48 | `V48__employee_personal_remarks.sql` | 個人備考 |
| V49 | `V49__clear_remarks_label_only.sql` | データ補正 |
| V50 | `V50__project_client_optimistic_lock.sql` | 案件・取引先 `version` |
| V51 | `V51__auth_user_mfa_required.sql` | `mfa_required` |

---

## 2. ドメイン別詳細定義

| ファイル | 主なテーブル |
|----------|----------------|
| [01_組織・認証.md](./01_組織・認証.md) | `department`, `auth_user*`, `audit_log` |
| [02_社員.md](./02_社員.md) | `employee*`, 勤怠・評価・給与・人事・有給 |
| [03_案件ワークフロー.md](./03_案件ワークフロー.md) | `dispatch_project`, `project_candidate`, 配属・状態・BP |
| [04_取引先CRM.md](./04_取引先CRM.md) | `dispatch_client*`, `client_event*`, `client_meeting*`, `client_issue` |
| [05_HR_ファイル_会議室.md](./05_HR_ファイル_会議室.md) | `hr_ops_request`, `file_attachment`, `meeting_room*` |

---

## 3. 共通規約

| 項目 | 規約 |
|------|------|
| 主キー | 多くは `BIGSERIAL` |
| 日時 | 多く `TEXT`（`YYYY-MM-DD'T'HH:MI:SS`、Asia/Tokyo 運用） |
| 論理削除 | `deleted_at`（取引先・ファイル） |
| 楽観ロック | `employee`, `dispatch_project`, `dispatch_client` の `version` |
| 外部キー | 原則 `ON DELETE CASCADE`（社員配下）／`SET NULL`（監査・参照） |

状態値の意味は [ステータス遷移](../../02_共通設計/ステータス遷移.md)。