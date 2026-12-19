# Workflow（案件・選考・配属）

| 項目 | 内容 |
|------|------|
| 版 | 2.0 |
| 更新日 | 2026-12-09 |
| コード | `ProjectWorkflowData`, `ProjectMatchingService`, `ProjectCandidateService`, `EmployeeProjectAssignmentService`, `EmployeeStatusMaintenanceService` |

---

## 1. 目的

案件マッチング以降を構造化し、**並列選考**と**配属確定による状態駆動**を一貫させる。

業務ルール:

1. **マッチ ≠ 採用** — `POST /api/project-match` は参考スコアのみ。
2. **並列選考** — 複数 `project_candidate` を同時に進行可。
3. **先定先得** — 先に `CONFIRMED` した案件が配属を獲得し、他案件の進行中候補は `LOST` 等へ。
4. **稼働状態は配属駆動** — `CONFIRMED` + 配属日付が `employee_status_suggestion` の主入力。

ステータス一覧は [ステータス遷移](./ステータス遷移.md)。

---

## 2. 概念モデル

```text
dispatch_project（案件 demand）
        │ 1
        │ N
project_candidate（選考）──── employee
        │ CONFIRMED
        ▼
employee_project_assignment（配属）
        │
        ├──► dispatch_project.headcount_filled / status 再計算
        ├──► 他 project_candidate をクローズ
        ├──► assignment_cancel_followup（取消時）
        └──► employee_status_suggestion → employee.work_status
```

BP 派生:

```text
dispatch_project.bp_help_requested
        ├── app_notification (BP_HELP_*)
        └── bp_help_referral（履歴書）→ 独自ステータス → 採用時 employee 紐付可
```

---

## 3. エンドツーエンド（社員派遣）

```text
1. 案件登録（OPEN）─ client_id / headcount / skills
2. POST /api/project-match または手動で POST .../candidates
3. PATCH /api/candidates/{id}/stage（提案〜面談）
4. POST /api/candidates/{id}/confirm
      → project_candidate.stage = CONFIRMED
      → employee_project_assignment 作成（PLANNED、日付はリクエスト）
      → headcount_filled++, 案件 status 自動更新
      → 他候補 LOST、BP 求援 autoCancel 条件なら OFF
      → employee_status_suggestion 生成
5. PATCH /api/assignments/{id} で ACTIVE / COMPLETED
6. POST .../assignments/{id}/cancel → CANCELLED + follow-up OPEN
7. バッチ or POST /api/employee-status/maintenance/run で提案・終了日処理
```

---

## 4. 案件ステータスと headcount

| 条件 | 結果 status |
|------|-------------|
| filled = 0 | OPEN |
| 0 < filled < required（無制限でなければ） | PARTIALLY_FILLED |
| filled ≥ required（無制限でなければ） | FILLED |
| 手動 | ON_HOLD / CLOSED / CANCELLED |

楽観ロック: 案件保存は `dispatch_project.version`（V50）。

---

## 5. 選考 API と副作用

| API | 主な副作用 |
|-----|------------|
| `PATCH .../stage` | stage / interview_at 更新 |
| `POST .../confirm` | 配属・headcount・他候補クローズ・状態提案 |
| `POST .../reject` | REJECTED |
| `POST .../withdraw` | WITHDRAWN |

同一 `(project_id, employee_id)` は DB UNIQUE。409 は [エラー処理](./エラー処理.md)。

---

## 6. 配属取消フォロー

配属 `cancel` 時 `AssignmentCancelFollowupService.createOnAssignmentCancel`:

- `assigned_to` ← 案件 `owner_user_id` または操作者
- `due_date` ← 今日 + `app.project.cancel-followup-days`（default 3）
- API で resolve / dismiss（権限は [権限マトリクス](./権限マトリクス.md)）

---

## 7. 画面・文書リンク

| 内容 | 文書 |
|------|------|
| 基本設計 | [案件・マッチング](../01_基本設計/案件・マッチング.md), [配属・契約管理](../01_基本設計/配属・契約管理.md) |
| API | [03_案件・配属・BP](../03_詳細設計/API仕様/03_案件・配属・BP.md) |
| DB | [03_案件ワークフロー](../03_詳細設計/DBテーブル定義/03_案件ワークフロー.md) |
| 通知 | [通知管理](./通知管理.md) |

---

## 8. 実装メモ

- スキーマ正本は Flyway PostgreSQL。SQLite 旧草案は `_legacy` のみ参照。
- 満員リマインド・社員状態メンテはスケジューラ＋管理者手動 `maintenance/run`。
- 案件削除は `relatedDataCleanupRepository.deleteProjectRelations` で候補・配属等を整理。