# API 仕様（索引）

| 項目 | 内容 |
|------|------|
| 版 | 2.0 |
| 更新日 | 2026-12-09 |
| 実装 | Spring Boot REST（`jp.dispatch.employee.controller`） |
| ベース URL | アプリ同一オリジン `/api`（開発時は Vite プロキシ経由） |

---

## 1. ドメイン別仕様書

| ファイル | 対象 Controller / 領域 |
|----------|-------------------------|
| [01_認証・ユーザー.md](./01_認証・ユーザー.md) | `AuthController`, `AuthUserController`, `AuditLogController`, `MyPageController`, ログアウト |
| [02_社員.md](./02_社員.md) | `EmployeeController`, `EmployeeStatusController`, `MasterImportController`（社員） |
| [03_案件・配属・BP.md](./03_案件・配属・BP.md) | `DispatchProjectController`, `ProjectCandidateController`, `EmployeeProjectAssignmentController`, `ProjectMatchController`, `AssignmentCancelFollowupController`, `BpHelpNotificationController`, `BpHelpReferralController` |
| [04_取引先・CRM.md](./04_取引先・CRM.md) | `ClientController`, `ClientEventController`, `ClientMeetingController`, `ClientIssueController` |
| [05_人事業務.md](./05_人事業務.md) | `HrOpsRequestController`, `HrOpsClientMailController`, `HrOpsPayrollMailController` |
| [06_ファイル・会議室.md](./06_ファイル・会議室.md) | `FileAttachmentController`, `MeetingRoomController`, `MeetingRoomReservationController` |

共通の権限・エラー規約は本書 §2〜§4。機能単位の可否は [権限マトリクス](../../02_共通設計/権限マトリクス.md) を参照。

---

## 2. 認証・セッション

| 項目 | 内容 |
|------|------|
| 方式 | HTTP セッション（`HttpSession` + Spring Security `SecurityContext`） |
| CSRF | 無効（SPA + 同一オリジン前提。`SecurityConfig`） |
| ログイン後 | セッション Cookie で以降の `/api/**` を認証 |

### 2.1 認証不要エンドポイント

| Method | Path |
|--------|------|
| POST | `/api/auth/login` |
| POST | `/api/auth/mfa/verify` |
| POST | `/api/auth/mfa/setup/begin` |
| POST | `/api/auth/mfa/setup/confirm` |

上記以外の `/api/**` は **未ログインで 401**（`SecurityConfig` の `authenticationEntryPoint`）。

### 2.2 ログアウト

| Method | Path | 認証 | レスポンス |
|--------|------|------|------------|
| POST | `/api/auth/logout` | 任意（セッション破棄） | **204 No Content** |

Spring Security の `logoutUrl` 設定。成功時はボディなし。

### 2.3 ログインフロー概要

1. `POST /api/auth/login` → `LoginResponseDto.status` が `SUCCESS` / `MFA_REQUIRED` / `MFA_SETUP_REQUIRED`
2. MFA 要時は `challengeToken` + TOTP で `POST /api/auth/mfa/verify` → `UserDto`
3. 初回 MFA 設定は `setup/begin` → `setup/confirm`（チャレンジまたはログイン済みセッション）
4. 以降 `GET /api/auth/me` でユーザー情報・ロール・兼職（`assignments`）を取得

### 2.4 権限チェックの実装位置

- **ゲートウェイ層**: Spring Security は「認証済みか」のみ判定。
- **業務層**: 各 `*Service` が `SecurityService` および `DataScopeService` で 403 を返す（`ResponseStatusException`）。
- **メソッドセキュリティ**: `@PreAuthorize` は補助的。主に Service 内の `require*` メソッドが正。

---

## 3. 共通レスポンス形式

### 3.1 成功

- JSON ボディは各 DTO（`record`）のフィールド名がそのままキー（camelCase）。
- 削除系の `void` は **200** かつ空ボディ、または実装どおり **204**（ログアウトのみ明示 204）。
- ファイル DL は `Content-Disposition: attachment` + バイナリ（`resume.xlsx`, `/api/files/{id}/download`）。

### 3.2 エラー

| HTTP | 発生例 | ボディ形式 |
|------|--------|------------|
| 401 | 未認証 | フィルタ経由: `{"detail":"認証が必要です"}` |
| 403 | 権限不足 | `ProblemDetail`（`title`=ステータス文字列、`detail`=日本語メッセージ）またはフィルタの `detail` JSON |
| 400 | バリデーション・業務ルール | `ProblemDetail` |
| 404 | リソースなし | `ProblemDetail` |
| 409 | 一意制約・楽観ロック競合 | `ProblemDetail`（`ApiExceptionHandler` が DB 制約を日本語化） |

詳細は [エラー処理](../../02_共通設計/エラー処理.md)。

### 3.3 ページング

`PagedResultDto` を返す API（ユーザー一覧）のみ `page`（1 始まり）・`size`・総件数等を利用。それ以外はクエリ絞り込み + 配列返却。

---

## 4. データ範囲（社員・案件）

業務ロールでも **参照できる社員・部門にスコープ** がある（`DataScopeService`）。

| ロール | 社員の可視範囲（概要） |
|--------|------------------------|
| ADMIN / HR | 全社 |
| SALES_HEAD | 全部門（人事部除外）・所属会社フィルタ |
| DIVISION_HEAD | 自事業部＋子部門 |
| DEPT_HEAD | 自部門 |

社員 API の検索・詳細・保存はスコープ外データで **403**。案件系は HR ロール自体が **403**（`canViewProjectFeatures()` が false）。

---

## 5. 関連設計

| 資料 | 内容 |
|------|------|
| [権限マトリクス](../../02_共通設計/権限マトリクス.md) | ロール×機能 |
| [Workflow](../../02_共通設計/Workflow.md) | 案件・選考・配属 |
| [DBテーブル定義](../DBテーブル定義/README.md) | Flyway 正本 |
| [認証・セキュリティ（基本設計）](../../01_基本設計/認証・セキュリティ.md) | MFA・画面 |