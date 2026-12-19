/** セキュリティ設定などへ遷移するときの戻り先ラベル解決 */

const PATH_BACK_LABELS = [
  { test: (p) => p === '/' || p === '', label: 'MyPageに戻る' },
  { test: (p) => p.startsWith('/employees'), label: '社員一覧に戻る' },
  { test: (p) => p.startsWith('/users'), label: 'ユーザー管理に戻る' },
  { test: (p) => p.startsWith('/admin/audit-logs'), label: '監査ログに戻る' },
  { test: (p) => p.startsWith('/admin/master-import'), label: 'マスタ一括登録に戻る' },
  { test: (p) => p.startsWith('/projects'), label: '案件一覧に戻る' },
  { test: (p) => p.startsWith('/clients'), label: '取引先一覧に戻る' },
  { test: (p) => p.startsWith('/files'), label: 'ファイル管理に戻る' },
  { test: (p) => p.startsWith('/hr-ops'), label: '人事業務に戻る' },
  { test: (p) => p.startsWith('/meeting-rooms'), label: '会議室予約に戻る' },
  { test: (p) => p.startsWith('/client-events'), label: 'イベント参加に戻る' },
  { test: (p) => p.startsWith('/client-records'), label: '議事録・タスクに戻る' },
];

export function resolveBackLabel(pathname) {
  const path = typeof pathname === 'string' ? pathname : '';
  for (const entry of PATH_BACK_LABELS) {
    if (entry.test(path)) return entry.label;
  }
  return '前の画面に戻る';
}

export function resolveSecurityBackTarget(state) {
  const from = typeof state?.from === 'string' ? state.from : '';
  if (!from || from.startsWith('/account/security')) {
    return { path: '/', label: 'MyPageに戻る' };
  }
  const label =
    typeof state?.fromLabel === 'string' && state.fromLabel.trim()
      ? state.fromLabel.trim()
      : resolveBackLabel(from.split('?')[0]);
  return { path: from, label };
}
