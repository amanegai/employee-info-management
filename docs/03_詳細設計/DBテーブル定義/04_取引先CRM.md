# DB テーブル定義 — 取引先・CRM

正本: V1（client_event 系）, V7–V9, V19, V21, V50。

---

## dispatch_client（取引先）

| 目的 | 取引先マスタ。案件 `client_id` の参照先。 |

| カラム | 型 | NULL | 備考 |
|--------|-----|------|------|
| id | BIGSERIAL | PK | |
| client_code | TEXT | NOT NULL UNIQUE | |
| name | TEXT | NOT NULL | |
| location / industry | TEXT | YES | |
| representative_name | TEXT | YES | |
| capital / employee_count | TEXT | YES | |
| established_date / trade_start_date | TEXT | YES | |
| payment_terms / payment_method | TEXT | YES | |
| client_rank | TEXT | YES | |
| contract_status | TEXT | NOT NULL | default 商談中 |
| contract_type | TEXT | YES | V8 |
| contract_renewal_date / contract_expiry_date | TEXT | YES | V8 |
| postal_code / address / phone / fax | TEXT | YES | V8 |
| company_url | TEXT | YES | |
| corporate_number / credit_info / credit_limit | TEXT | YES | |
| accounting_contact_* | TEXT | YES | V9 分割 |
| primary_internal_contact | TEXT | YES | |
| invoice_delivery_address | TEXT | YES | |
| notes | TEXT | YES | |
| version | INTEGER | NOT NULL | V50 |
| created_at / updated_at | TEXT | NOT NULL | |
| deleted_at | TEXT | YES | 論理削除 |

**インデックス**: name, contract_status, deleted_at。

---

## dispatch_client_contact（先方担当）

| カラム | 型 | NULL | 備考 |
|--------|-----|------|------|
| id | BIGSERIAL | PK | |
| client_id | BIGINT | NOT NULL | FK CASCADE |
| contact_name | TEXT | NOT NULL | |
| department / position / project_name | TEXT | YES | |
| phone | TEXT | YES | |
| email1 / email2 / email3 | TEXT | YES | |
| responsibility / notes | TEXT | YES | |
| sort_order | INT | NOT NULL | |

**インデックス**: `idx_dispatch_client_contact_client`。

---

## dispatch_client_internal_contact（自社担当）

V19: `employee_id`（任意）で社員マスタとリンク可能。

| カラム | 型 | NULL | 備考 |
|--------|-----|------|------|
| client_id | BIGINT | NOT NULL | FK CASCADE |
| contact_name | TEXT | NOT NULL | |
| employee_id | BIGINT | YES | FK → employee |

---

## client_event（顧客イベント）

| カラム | 型 | NULL | 備考 |
|--------|-----|------|------|
| id | BIGSERIAL | PK | |
| client_id | BIGINT | YES | V21 → dispatch_client |
| client_name | TEXT | NOT NULL | |
| event_name | TEXT | NOT NULL | |
| event_date | TEXT | NOT NULL | |
| event_time / location | TEXT | YES | |
| event_type | TEXT | NOT NULL | |
| event_status | TEXT | NOT NULL | |
| notes | TEXT | YES | |
| created_by | BIGINT | YES | FK auth_user |
| created_at / updated_at | TEXT | NOT NULL | |

**子テーブル**: `client_event_participant`（UNIQUE event+employee）, `client_event_reminder_log`。

**インデックス**: event_date, client_name, client_id, status。

---

## client_meeting（議事録）

| カラム | 型 | NULL | 備考 |
|--------|-----|------|------|
| client_id | BIGINT | YES | V21 |
| client_name | TEXT | NOT NULL | |
| title | TEXT | NOT NULL | |
| meeting_date | TEXT | NOT NULL | |
| minutes_body / agenda | TEXT | YES | |
| issues_summary | TEXT | YES | |

**子テーブル**: `client_meeting_attendee`（UNIQUE meeting+employee）。

---

## client_issue（課題）

| カラム | 型 | NULL | 備考 |
|--------|-----|------|------|
| client_name | TEXT | NOT NULL | |
| meeting_id | BIGINT | YES | FK meeting SET NULL |
| title | TEXT | NOT NULL | |
| status | TEXT | NOT NULL | default 未着手 |
| priority | TEXT | NOT NULL | default 中 |
| due_date | TEXT | YES | |
| assignee_employee_id | BIGINT | YES | FK employee SET NULL |
| created_by | BIGINT | YES | |

**インデックス**: client_name, status, due_date, meeting_id, assignee。