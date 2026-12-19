# 画面キャプチャ一覧

基本設計書から相対パス `../design-screenshots/` で参照する。  
再撮影: `node capture-all.mjs` / `node capture-modals.mjs`（要: サーバ起動・admin MFA 一時解除）。

| ファイル | 内容 |
|----------|------|
| `01-login.png` | ログイン |
| `02-login-2fa.png` | MFA チャレンジ |
| `03-mypage.png` | MyPage（管理者） |
| `03b-notification-panel.png` | 通知パネル |
| `04-employees.png` | 社員一覧 |
| `04b-employee-detail.png` | 社員詳細 |
| `04c-modal-resume.png` | モーダル：技術履歴書 |
| `04d-modal-appeal.png` | モーダル：アピール文書 |
| `04e-modal-personal-summary.png` | モーダル：個人情報サマリー |
| `04f-modal-bulk-payroll.png` | モーダル：給与明細一括送信 |
| `04g-employee-new.png` | 社員新規 |
| `04h-employee-edit.png` | 社員編集 |
| `04i-modal-employee-photo.png` | モーダル：社員写真 |
| `04j-employee-projects-tab.png` | 社員詳細・案件配属タブ |
| `04k-modal-assignment-edit.png` | モーダル：配属編集 |
| `04l-modal-assignment-cancel.png` | モーダル：配属取消確認 |
| `05-project-match.png` | 案件マッチング |
| `06-projects.png` | 案件一覧 |
| `06b-project-detail.png` | 案件詳細 |
| `06c-modal-project-summary.png` | モーダル：案件情報サマリ |
| `06d-modal-confirm-hire.png` | モーダル：採用確定 |
| `06e-project-new.png` | 案件新規 |
| `07-bp-help.png` | BP求援一覧 |
| `08-files.png` | ファイル管理 |
| `09-meeting-rooms.png` | 会議室カレンダー |
| `09b-modal-room-create.png` | モーダル：新規会議室 |
| `09c-modal-room-settings.png` | モーダル：会議室設定 |
| `10-status-suggestions.png` | 状態提案 |
| `11-assignment-cancel.png` | 配属取消フォロー一覧 |
| `11b-modal-followup-complete.png` | モーダル：フォロー完了 |
| `12-clients.png` | 取引先一覧 |
| `12b-client-detail.png` | 取引先詳細 |
| `12c-client-new.png` | 取引先新規 |
| `13-client-events.png` | イベント一覧 |
| `13b-client-event-new.png` | イベント新規 |
| `14-client-records.png` | 議事録・タスク |
| `14b-client-record-new.png` | 議事録新規 |
| `15-hr-ops.png` | 人事業務ハブ |
| `16-hr-certificate.png` | 証明書 |
| `16b-hr-application.png` | 申請 |
| `17-hr-application-review.png` | 申請レビュー |
| `18-hr-payroll.png` | 給与明細 |
| `19-hr-client-send.png` | 取引先送付 |
| `19b-hr-onboarding-preparing.png` | 入社手続（準備中） |
| `20-users.png` | ユーザー管理 |
| `20b-modal-user-create.png` | モーダル：新規ユーザー |
| `20c-modal-user-edit.png` | モーダル：ユーザー編集 |
| `21-audit-logs.png` | 監査ログ |
| `22-master-import.png` | マスタ一括登録 |
| `23-account-security.png` | アカウントセキュリティ |

**備考:** `window.confirm` / `prompt` は OS ネイティブダイアログのため画像なし。文言は各基本設計の操作表に記載。
