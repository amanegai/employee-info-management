import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import AppFooter from '../components/AppFooter';
import PageHeader from '../components/PageHeader';
import ListSectionBar from '../components/ListSectionBar';
import { useAppMessage } from '../context/MessageContext';

const ACTION_LABELS = {
  LOGIN: 'ログイン',
  MFA_VERIFY: '二段階認証',
  MFA_RECOVERY_USED: '復旧コード使用',
  MFA_ENABLE: '二段階認証有効化',
  MFA_DISABLE: '二段階認証無効化',
  MFA_RECOVERY_REGENERATE: '復旧コード再発行',
  USER_CREATE: 'ユーザー作成',
  USER_UPDATE: 'ユーザー更新',
  USER_DELETE: 'ユーザー削除',
  EMPLOYEE_CREATE: '社員登録',
  EMPLOYEE_UPDATE: '社員更新',
  EMPLOYEE_DELETE: '社員削除',
  CONFIRM_HIRE: '採用確定',
  SUGGESTION_APPLY: '状態提案適用',
  SUGGESTION_DISMISS: '状態提案無視',
  ASSIGNMENT_CANCEL: '配属取消',
  STATUS_MAINTENANCE: '状態メンテナンス',
  MASTER_IMPORT: 'マスタ一括登録',
};

const ACTION_TONES = {
  LOGIN: 'auth',
  MFA_VERIFY: 'auth',
  MFA_RECOVERY_USED: 'auth',
  MFA_ENABLE: 'auth',
  MFA_DISABLE: 'auth',
  MFA_RECOVERY_REGENERATE: 'auth',
  USER_CREATE: 'user',
  USER_UPDATE: 'user',
  USER_DELETE: 'user',
  EMPLOYEE_CREATE: 'employee',
  EMPLOYEE_UPDATE: 'employee',
  EMPLOYEE_DELETE: 'employee',
  CONFIRM_HIRE: 'project',
  SUGGESTION_APPLY: 'status',
  SUGGESTION_DISMISS: 'status',
  ASSIGNMENT_CANCEL: 'project',
  STATUS_MAINTENANCE: 'status',
  MASTER_IMPORT: 'employee',
};

const PAGE_SIZE_OPTIONS = [20, 50, 100];
const DEFAULT_PAGE_SIZE = 50;

const EMPTY_FILTERS = {
  keyword: '',
  action: '',
  dateFrom: '',
  dateTo: '',
};

function formatDateTime(value) {
  if (!value) return '—';
  const normalized = value.replace('T', ' ').slice(0, 19);
  const [date, time] = normalized.split(' ');
  if (!date || !time) return normalized;
  return `${date.replace(/-/g, '/')} ${time}`;
}

function formatEntity(entityType, entityId) {
  if (!entityType) return '—';
  const labels = {
    auth_user: 'ユーザー',
    employee: '社員',
    user: 'ユーザー',
    project: '案件',
    candidate: '候補者',
    assignment: '配属',
    suggestion: '状態提案',
    dispatch_client: '取引先',
  };
  const label = labels[entityType] || entityType;
  return entityId ? `${label} #${entityId}` : label;
}

function buildPageItems(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items = [];
  const push = (value) => {
    if (items[items.length - 1] !== value) items.push(value);
  };
  push(1);
  if (page > 3) push('…');
  for (let p = Math.max(2, page - 1); p <= Math.min(totalPages - 1, page + 1); p += 1) {
    push(p);
  }
  if (page < totalPages - 2) push('…');
  push(totalPages);
  return items;
}

function AuditLogPagination({
  page,
  totalPages,
  total,
  pageSize,
  loading,
  onPageChange,
  onPageSizeChange,
}) {
  if (total <= 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const pageItems = buildPageItems(page, totalPages);

  return (
    <div className="audit-log-pagination" aria-label="ページネーション">
      <div className="audit-log-pagination-meta">
        <span>
          全 {total} 件中 {from}–{to} 件
        </span>
        <label className="audit-log-page-size">
          <span>表示件数</span>
          <select
            className="form-select form-select-sm"
            value={pageSize}
            disabled={loading}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label="1ページあたりの表示件数"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}件
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="audit-log-pagination-controls">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm app-btn"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(1)}
          title="最初のページ"
          aria-label="最初のページ"
        >
          «
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm app-btn"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(page - 1)}
        >
          前へ
        </button>
        <div className="audit-log-page-numbers" role="group" aria-label="ページ番号">
          {pageItems.map((item, index) =>
            item === '…' ? (
              <span key={`ellipsis-${index}`} className="audit-log-page-ellipsis">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className={`btn btn-sm app-btn audit-log-page-btn${
                  item === page ? ' is-active' : ' btn-outline-secondary'
                }`}
                disabled={loading || item === page}
                onClick={() => onPageChange(item)}
                aria-current={item === page ? 'page' : undefined}
              >
                {item}
              </button>
            ),
          )}
        </div>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm app-btn"
          disabled={page >= totalPages || loading}
          onClick={() => onPageChange(page + 1)}
        >
          次へ
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm app-btn"
          disabled={page >= totalPages || loading}
          onClick={() => onPageChange(totalPages)}
          title="最後のページ"
          aria-label="最後のページ"
        >
          »
        </button>
      </div>
    </div>
  );
}

export default function AuditLogPage() {
  const { showMessage } = useAppMessage();
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);

  const totalPages = useMemo(
    () => (pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1),
    [total, pageSize],
  );

  const loadData = useCallback(
    async (filters = appliedFilters, pageToLoad = page) => {
      setLoading(true);
      try {
        const params = {
          page: pageToLoad,
          size: pageSize,
        };
        if (filters.keyword?.trim()) params.keyword = filters.keyword.trim();
        if (filters.action) params.action = filters.action;
        if (filters.dateFrom) params.dateFrom = filters.dateFrom;
        if (filters.dateTo) params.dateTo = filters.dateTo;
        const result = await api.listAuditLogs(params);
        const items = Array.isArray(result) ? result : (result?.items ?? []);
        const nextTotal = Array.isArray(result) ? result.length : Number(result?.total ?? 0);
        const maxPage = Math.max(1, Math.ceil(nextTotal / pageSize) || 1);
        if (pageToLoad > maxPage) {
          setPage(maxPage);
          return;
        }
        setLogs(items);
        setTotal(nextTotal);
      } catch (e) {
        showMessage(e.message || '監査ログの取得に失敗しました', 'danger');
        setLogs([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [appliedFilters, page, pageSize, showMessage],
  );

  useEffect(() => {
    loadData(appliedFilters, page);
  }, [appliedFilters, page, pageSize, loadData]);

  function updateDraft(field, value) {
    setDraftFilters((prev) => ({ ...prev, [field]: value }));
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...draftFilters });
  }

  function handleReset() {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  }

  function handlePageSizeChange(nextSize) {
    setPageSize(nextSize);
    setPage(1);
  }

  return (
    <div className="container-fluid py-4 px-3 px-lg-5 list-page audit-log-page">
      <PageHeader
        guideId="audit-log"
        icon="bi-journal-text"
        iconClassName="audit-log-page-icon"
        title="操作監査ログ"
        lead="ログイン・権限変更・社員操作など重要操作の記録"
      >
        <Link to="/users" className="btn btn-outline-secondary app-btn">
          <i className="bi bi-arrow-left" aria-hidden="true" />
          ユーザー管理に戻る
        </Link>
      </PageHeader>

      <section className="table-section list-section-panel audit-log-section">
        <ListSectionBar icon="bi-clock-history" title="ログ一覧" count={total} hideCount={loading} />

        <div className="list-section-body audit-log-body">
          <form className="audit-log-toolbar" onSubmit={handleSearch}>
            <div className="audit-log-filters">
              <div className="audit-log-filter audit-log-filter--keyword">
                <label htmlFor="auditKeyword" className="audit-log-filter-label">
                  <i className="bi bi-search" aria-hidden="true" />
                  キーワード
                </label>
                <input
                  id="auditKeyword"
                  type="search"
                  className="form-control form-control-sm"
                  placeholder="ユーザー名・詳細・IP など"
                  value={draftFilters.keyword}
                  onChange={(e) => updateDraft('keyword', e.target.value)}
                />
              </div>
              <div className="audit-log-filter">
                <label htmlFor="auditActionFilter" className="audit-log-filter-label">
                  <i className="bi bi-sliders" aria-hidden="true" />
                  操作種別
                </label>
                <select
                  id="auditActionFilter"
                  className="form-select form-select-sm audit-log-filter-select"
                  value={draftFilters.action}
                  onChange={(e) => updateDraft('action', e.target.value)}
                >
                  <option value="">すべて</option>
                  {Object.entries(ACTION_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="audit-log-filter">
                <label htmlFor="auditDateFrom" className="audit-log-filter-label">
                  <i className="bi bi-calendar-event" aria-hidden="true" />
                  開始日
                </label>
                <input
                  id="auditDateFrom"
                  type="date"
                  className="form-control form-control-sm"
                  value={draftFilters.dateFrom}
                  onChange={(e) => updateDraft('dateFrom', e.target.value)}
                />
              </div>
              <div className="audit-log-filter">
                <label htmlFor="auditDateTo" className="audit-log-filter-label">
                  <i className="bi bi-calendar-check" aria-hidden="true" />
                  終了日
                </label>
                <input
                  id="auditDateTo"
                  type="date"
                  className="form-control form-control-sm"
                  value={draftFilters.dateTo}
                  onChange={(e) => updateDraft('dateTo', e.target.value)}
                />
              </div>
            </div>
            <div className="audit-log-toolbar-actions">
              <button type="submit" className="btn btn-primary btn-sm app-btn" disabled={loading}>
                <i className="bi bi-search" aria-hidden="true" />
                検索
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm app-btn"
                onClick={handleReset}
                disabled={loading}
              >
                クリア
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm app-btn audit-log-refresh-btn"
                onClick={() => loadData(appliedFilters, page)}
                disabled={loading}
              >
                <i className="bi bi-arrow-clockwise" aria-hidden="true" />
                更新
              </button>
            </div>
          </form>

          <AuditLogPagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            loading={loading}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />

          {loading ? (
            <div className="page-state-panel audit-log-state">
              <div className="spinner-border text-primary" role="status" />
              <p className="mb-0 text-muted small">ログを読み込んでいます…</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="page-state-panel audit-log-state">
              <i className="bi bi-inbox audit-log-empty-icon" aria-hidden="true" />
              <p className="mb-0 text-muted">該当する監査ログがありません。</p>
            </div>
          ) : (
            <div className="audit-log-table-wrap">
              <table className="table align-middle mb-0 audit-log-table">
                <thead>
                  <tr>
                    <th>日時</th>
                    <th>ユーザー</th>
                    <th>操作</th>
                    <th>対象</th>
                    <th>詳細</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => {
                    const tone = ACTION_TONES[log.action] || 'default';
                    return (
                      <tr key={log.id}>
                        <td className="audit-log-time">
                          <span className="audit-log-time-date">{formatDateTime(log.occurredAt)}</span>
                        </td>
                        <td>
                          <span className="audit-log-user">
                            <i className="bi bi-person-circle" aria-hidden="true" />
                            {log.username}
                          </span>
                        </td>
                        <td>
                          <span className={`audit-log-action-badge audit-log-action-badge--${tone}`}>
                            {ACTION_LABELS[log.action] || log.action}
                          </span>
                        </td>
                        <td className="audit-log-entity">{formatEntity(log.entityType, log.entityId)}</td>
                        <td className="audit-log-detail">{log.detail || '—'}</td>
                        <td className="audit-log-ip">
                          <code>{log.ipAddress || '—'}</code>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && logs.length > 0 && (
            <AuditLogPagination
              page={page}
              totalPages={totalPages}
              total={total}
              pageSize={pageSize}
              loading={loading}
              onPageChange={setPage}
              onPageSizeChange={handlePageSizeChange}
            />
          )}
        </div>
      </section>

      <AppFooter />
    </div>
  );
}
