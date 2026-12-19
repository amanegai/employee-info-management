# API 仕様 — 取引先・CRM

| 項目 | 内容 |
|------|------|
| 版 | 2.0 |
| 更新日 | 2026-12-09 |
| Controller | `ClientController`, `ClientEventController`, `ClientMeetingController`, `ClientIssueController` |

---

## 1. 権限サマリ

| 操作 | 条件 |
|------|------|
| 閲覧 | `canViewClientRecords()` / `canViewClientEvents()`（ADMIN, HR, SALES_HEAD, DIVISION_HEAD, DEPT_HEAD） |
| 編集 | `canWriteClientRecords()`（同上ロール） |
| 取引先の関連案件一覧 | 追加で `canViewProjectFeatures()`（**HR 不可**） |

403 例:「取引先情報の閲覧/編集権限がありません」「案件機能の閲覧権限がありません」。

---

## 2. 取引先マスタ（`ClientController` — `/api/clients`）

### GET `/api/clients/summary`

| Response | `ClientSummaryDto`（件数・ランク別等） |

### GET `/api/clients/meta/contract-statuses`

| Response | 契約ステータスコード一覧 |

### GET `/api/clients/meta/ranks`

| Response | 顧客ランク一覧 |

### GET `/api/clients/meta/contract-types`

| Response | 契約形態一覧 |

### GET `/api/clients/meta/eligible-internal-contacts`

| Response | `ClientInternalContactCandidateDto[]`（自社担当候補社員） |

### GET `/api/clients`

| Query | `keyword`, `name`, `location`, `contractStatus` |
| Response | `ClientDto[]` |
| Notes | 論理削除（`deleted_at`）除外。 |

### GET `/api/clients/{id}`

| Response | `ClientDetailDto`（連絡先・自社担当・`version`） |

### GET `/api/clients/{id}/projects`

| Response | `DispatchProjectDto[]` |
| Notes | 案件閲覧権限が必要。 |

### POST `/api/clients`

| Request | `ClientSaveRequest` |
| Response | `ClientDetailDto` |

### PUT `/api/clients/{id}`

| Request | `ClientSaveRequest`（`version` 楽観ロック） |
| Response | `ClientDetailDto` |

### DELETE `/api/clients/{id}`

| Response | 空 |
| Notes | 論理削除が主。 |

---

## 3. 顧客イベント（`ClientEventController` — `/api/client-events`）

### GET `/api/client-events/meta/event-types`

| Response | イベント種別一覧 |

### GET `/api/client-events/meta/event-statuses`

| Response | ステータス一覧 |

### GET `/api/client-events/eligible-participants`

| Response | `EligibleParticipantDto[]` |

### GET `/api/client-events`

| Query | `keyword`, `eventType`, `eventStatus`, `dateFrom`, `dateTo`, `participantEmployeeId` |
| Response | `ClientEventDto[]` |

### GET `/api/client-events/{id}`

| Response | `ClientEventDto` |

### POST `/api/client-events/check-overlaps`

| Query | `excludeEventId`（更新時） |
| Request | `ClientEventSaveRequest` |
| Response | `ClientEventOverlapDto[]` |
| Notes | 参加者の日程重複チェック（保存前）。 |

### POST `/api/client-events`

| Request | `ClientEventSaveRequest`（`clientId` 推奨、`participants`） |
| Response | `ClientEventDto` |

### PUT `/api/client-events/{id}`

| Request | `ClientEventSaveRequest` |
| Response | `ClientEventDto` |

### DELETE `/api/client-events/{id}`

| Response | 空 |

---

## 4. 議事録（`ClientMeetingController` — `/api/client-meetings`）

### GET `/api/client-meetings/meta/task-statuses`

| Response | タスクステータス |

### GET `/api/client-meetings/meta/task-priorities`

| Response | 優先度 |

### GET `/api/client-meetings/eligible-attendees`

| Response | `EligibleParticipantDto[]` |

### GET `/api/client-meetings/summaries`

| Query | `clientName` |
| Response | `ClientMeetingSummaryDto[]` |

### GET `/api/client-meetings`

| Query | `keyword`, `dateFrom`, `dateTo`, `attendeeEmployeeId`, `taskStatus`, `taskAssigneeEmployeeId` |
| Response | `ClientMeetingDto[]` |

### GET `/api/client-meetings/{id}`

| Response | `ClientMeetingDto` |

### POST `/api/client-meetings`

| Request | `ClientMeetingSaveRequest` |
| Response | `ClientMeetingDto` |

### PUT `/api/client-meetings/{id}`

| Request | `ClientMeetingSaveRequest` |
| Response | `ClientMeetingDto` |

### DELETE `/api/client-meetings/{id}`

| Response | 空 |

---

## 5. 課題管理（`ClientIssueController` — `/api/client-issues`）

### GET `/api/client-issues/meta/statuses`

| Response | 課題ステータス |

### GET `/api/client-issues/meta/priorities`

| Response | 優先度 |

### GET `/api/client-issues/eligible-assignees`

| Response | `EligibleParticipantDto[]` |

### GET `/api/client-issues`

| Query | `keyword`, `status`, `priority`, `dateFrom`, `dateTo`, `assigneeEmployeeId`, `meetingId` |
| Response | `ClientIssueDto[]` |

### GET `/api/client-issues/{id}`

| Response | `ClientIssueDto` |

### POST `/api/client-issues`

| Request | `ClientIssueSaveRequest` |
| Response | `ClientIssueDto` |

### PUT `/api/client-issues/{id}`

| Request | `ClientIssueSaveRequest` |
| Response | `ClientIssueDto` |

### DELETE `/api/client-issues/{id}`

| Response | 空 |

---

## 6. マスタ一括

取引先 Excel 一括は [02_社員 §5](./02_社員.md) の `POST /api/admin/master/clients/import`。

---

## 7. 関連テーブル

[DB 04_取引先CRM](../DBテーブル定義/04_取引先CRM.md)。