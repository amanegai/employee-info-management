import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AlignedJapaneseName from '../AlignedJapaneseName';
import { roleLabel } from '../../auth';
import { api } from '../../api';
import { getNthWorkdayOfMonth } from '../../utils/japaneseHolidays';
import { EMPTY_DISPLAY } from '../../utils';

function dash(value) {
  if (value == null || value === '') return EMPTY_DISPLAY;
  return value;
}

function formatYearMonthJa(date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

function formatYmdSlash(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return EMPTY_DISPLAY;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

function formatMmDd(iso) {
  if (!iso || typeof iso !== 'string') return EMPTY_DISPLAY;
  const m = iso.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[2]}/${m[3]}`;
  const m2 = iso.match(/(\d{2})\/(\d{2})/);
  if (m2) return `${m2[1]}/${m2[2]}`;
  return iso.slice(0, 10);
}

function WidgetCard({ id, title, icon, children, className = '', headerRight = null }) {
  return (
    <section className={`mypage-widget ${className}`} data-widget={id} aria-label={title}>
      <div className="mypage-widget-head">
        <div className="mypage-widget-head-main">
          <i className={`bi ${icon}`} aria-hidden="true" />
          <h2 className="mypage-widget-title">{title}</h2>
        </div>
        {headerRight}
      </div>
      <div className="mypage-widget-body">{children}</div>
    </section>
  );
}

function PreparingBlock({ hint = 'この機能は準備中です' }) {
  return (
    <div className="mypage-widget-preparing">
      <span className="mypage-coming-soon-badge">準備中</span>
      <p className="mypage-widget-preparing-hint mb-0">{hint}</p>
    </div>
  );
}

/** W01 お知らせ — 人事・営業のみ実データ。空は案内文 */
export function NoticeWidget({ notices = [], noticesReadable }) {
  const list = Array.isArray(notices) ? notices : [];
  return (
    <WidgetCard id="W01" title="お知らせ" icon="bi-megaphone" className="mypage-widget--notice">
      {!noticesReadable || list.length === 0 ? (
        <div className="mypage-notice-empty">
          <i className="bi bi-info-circle" aria-hidden="true" />
          <span>現在、お知らせはありません。</span>
        </div>
      ) : (
        <ul className="mypage-notice-list mb-0">
          {list.slice(0, 3).map((item) => (
            <li key={item.id} className={`mypage-notice-item${item.unread ? ' is-unread' : ''}`}>
              <time className="mypage-notice-date" dateTime={item.createdAt}>
                {formatMmDd(item.createdAt)}
              </time>
              <span className="mypage-notice-title">{item.title || EMPTY_DISPLAY}</span>
              {item.unread && <span className="mypage-notice-new">NEW</span>}
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}

/** W02 個人基本情報 */
export function PersonalWidget({ data }) {
  const linked = Boolean(data?.employeeLinked);
  return (
    <WidgetCard id="W02" title="個人基本情報" icon="bi-person-vcard" className="mypage-widget--personal">
      {!linked ? (
        <div className="mypage-unlinked-note mb-0">
          <i className="bi bi-info-circle" aria-hidden="true" />
          <span>社員マスタとの連携がまだありません。ユーザー管理から連携できます。</span>
        </div>
      ) : (
        <div className="mypage-personal-widget">
          <div className="mypage-personal-hero">
            <div className="mypage-personal-hero-main">
              <div className="mypage-personal-photo">
                {data.photoUrl ? (
                  <img src={data.photoUrl} alt="" className="mypage-personal-photo-img" />
                ) : (
                  <div className="mypage-personal-photo-placeholder" aria-hidden="true">
                    <i className="bi bi-person" />
                  </div>
                )}
              </div>
              <div className="mypage-personal-hero-text">
                <AlignedJapaneseName name={data.name || data.displayName} kana={data.nameKana} />
              </div>
            </div>
            <div className="mypage-personal-hero-badges">
              <span className="mypage-personal-badge is-code">{dash(data.employeeCode)}</span>
              <span className="mypage-personal-badge is-type">{dash(data.employeeType)}</span>
            </div>
          </div>

          <div className="mypage-personal-grid">
            <div className="mypage-personal-field">
              <i className="bi bi-building" aria-hidden="true" />
              <div className="mypage-personal-field-body">
                <span className="mypage-personal-label">所属会社</span>
                <span className="mypage-personal-value">{dash(data.affiliationCompany)}</span>
              </div>
            </div>
            <div className="mypage-personal-field">
              <i className="bi bi-diagram-3" aria-hidden="true" />
              <div className="mypage-personal-field-body">
                <span className="mypage-personal-label">所属部門</span>
                <span className="mypage-personal-value">{dash(data.departmentName)}</span>
              </div>
            </div>
            <div className="mypage-personal-field">
              <i className="bi bi-briefcase" aria-hidden="true" />
              <div className="mypage-personal-field-body">
                <span className="mypage-personal-label">役職</span>
                <span className="mypage-personal-value">{dash(data.position)}</span>
              </div>
            </div>
            <div className="mypage-personal-field">
              <i className="bi bi-telephone" aria-hidden="true" />
              <div className="mypage-personal-field-body">
                <span className="mypage-personal-label">電話</span>
                <span className="mypage-personal-value">{dash(data.phone)}</span>
              </div>
            </div>
            <div className="mypage-personal-field mypage-personal-field--wide">
              <i className="bi bi-envelope" aria-hidden="true" />
              <div className="mypage-personal-field-body">
                <span className="mypage-personal-label">メール</span>
                <span className="mypage-personal-value">{dash(data.email)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </WidgetCard>
  );
}

/** W03 有給休暇情報 — 当面準備中 */
export function PaidLeaveWidget() {
  return (
    <WidgetCard id="W03" title="有給休暇情報" icon="bi-calendar-heart" className="mypage-widget--paid">
      <PreparingBlock />
    </WidgetCard>
  );
}

const APPLICATION_ENTRIES = [
  { id: 'paid-leave', label: '有給休暇申請', icon: 'bi-calendar-check', paidLeaveOnly: true },
  { id: 'expense', label: '経費精算', icon: 'bi-receipt' },
  { id: 'transport', label: '交通費申請', icon: 'bi-train-front' },
  { id: 'certificate', label: '証明書申請', icon: 'bi-file-earmark-text' },
  { id: 'profile', label: '個人情報変更', icon: 'bi-person-gear' },
  { id: 'status', label: '申請状況確認', icon: 'bi-list-check' },
];

/** W05 各種申請 — 未実装は準備中 */
export function ApplicationWidget({ paidLeaveEligible }) {
  const entries = APPLICATION_ENTRIES.filter((e) => !e.paidLeaveOnly || paidLeaveEligible !== false);
  return (
    <WidgetCard id="W05" title="各種申請" icon="bi-file-earmark-plus">
      {entries.length === 0 ? (
        <p className="mypage-widget-empty mb-0">利用可能な申請はありません</p>
      ) : (
        <div className="mypage-app-grid">
          {entries.map((item) => (
            <button key={item.id} type="button" className="mypage-app-entry" disabled title="準備中">
              <span className="mypage-app-entry-icon" aria-hidden="true">
                <i className={`bi ${item.icon}`} />
              </span>
              <span className="mypage-app-entry-text">
                <span className="mypage-app-entry-label">{item.label}</span>
                <span className="mypage-app-entry-status">準備中</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}

function assignmentStatusLabel(status) {
  if (status === 'ACTIVE') return '稼働中';
  if (status === 'PLANNED') return '開始予定';
  return status || EMPTY_DISPLAY;
}

/** W06 参画情報 */
export function ParticipationWidget({ items = [], workStatus }) {
  const list = Array.isArray(items) ? items : [];
  return (
    <WidgetCard id="W06" title="参画情報" icon="bi-briefcase">
      {list.length === 0 ? (
        <p className="mypage-widget-empty mb-0">現在参画中の案件はありません</p>
      ) : (
        <ul className="mypage-participation-list mb-0">
          {list.map((row) => (
            <li key={row.assignmentId} className="mypage-participation-item">
              <div className="mypage-participation-name">{dash(row.projectName)}</div>
              <div className="mypage-participation-meta">
                <span>{dash(row.clientName)}</span>
                <span>
                  {dash(row.startDate)}
                  {' ～ '}
                  {row.endDate ? row.endDate : ''}
                </span>
              </div>
              <div className="mypage-participation-meta">
                <span>担当営業：{dash(row.ownerDisplayName)}</span>
                <span>稼働状況：{dash(row.workStatus || workStatus || assignmentStatusLabel(row.status))}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}

/** W04 勤務登録 — 対象年月=当月、提出期限=翌月第5営業日、状況は当面準備中 */
export function AttendanceRegisterWidget() {
  const { targetLabel, deadlineLabel } = useMemo(() => {
    const now = new Date();
    const targetLabelText = formatYearMonthJa(now);
    let nextYear = now.getFullYear();
    let nextMonth = now.getMonth() + 2; // 1-based month of next calendar month
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    const deadline = getNthWorkdayOfMonth(nextYear, nextMonth, 5);
    return {
      targetLabel: targetLabelText,
      deadlineLabel: formatYmdSlash(deadline),
    };
  }, []);

  return (
    <WidgetCard id="W04" title="勤務登録" icon="bi-journal-check" className="mypage-widget--attendance">
      <div className="mypage-attendance">
        <div className="mypage-attendance-metrics">
          <div className="mypage-attendance-field">
            <i className="bi bi-calendar3" aria-hidden="true" />
            <div className="mypage-attendance-field-body">
              <span className="mypage-attendance-label">対象年月</span>
              <span className="mypage-attendance-value">{targetLabel}</span>
            </div>
          </div>
          <div className="mypage-attendance-field">
            <i className="bi bi-hourglass-split" aria-hidden="true" />
            <div className="mypage-attendance-field-body">
              <span className="mypage-attendance-label">提出期限</span>
              <span className="mypage-attendance-value">{deadlineLabel}</span>
            </div>
          </div>
          <div className="mypage-attendance-field">
            <i className="bi bi-flag" aria-hidden="true" />
            <div className="mypage-attendance-field-body">
              <span className="mypage-attendance-label">提出状況</span>
              <span className="mypage-attendance-status">準備中</span>
            </div>
          </div>
        </div>
        <div className="mypage-attendance-actions">
          <button
            type="button"
            className="btn btn-sm btn-primary app-btn mypage-attendance-btn"
            disabled
            title="準備中"
          >
            <i className="bi bi-pencil-square" aria-hidden="true" />
            勤務登録
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-primary app-btn mypage-attendance-btn"
            disabled
            title="準備中"
          >
            <i className="bi bi-clock-history" aria-hidden="true" />
            勤務履歴
          </button>
        </div>
      </div>
    </WidgetCard>
  );
}

export function PreparingWidget({ id, title, icon }) {
  return (
    <WidgetCard id={id} title={title} icon={icon}>
      <PreparingBlock />
    </WidgetCard>
  );
}

function StatusMetricItems({ items, columns = 4 }) {
  const colClass = columns === 6 ? ' is-cols-6' : columns === 5 ? ' is-cols-5' : columns === 3 ? ' is-cols-3' : '';
  return (
    <div className={`mypage-status-metrics${colClass}`}>
      {items.map((item) => {
        const clickable = typeof item.onClick === 'function' && !item.preparing;
        const className = `mypage-status-metric${clickable ? ' is-clickable' : ''}${item.active ? ' is-active' : ''}`;
        const body = (
          <>
            <span className="mypage-status-metric-label">{item.label}</span>
            {item.preparing ? (
              <span className="mypage-status-metric-badge">準備中</span>
            ) : (
              <span className="mypage-status-metric-value">
                {item.value}
                {item.unit ? <small>{item.unit}</small> : null}
              </span>
            )}
          </>
        );
        if (clickable) {
          return (
            <button
              key={item.label}
              type="button"
              className={className}
              onClick={item.onClick}
              aria-expanded={Boolean(item.active)}
            >
              {body}
            </button>
          );
        }
        return (
          <div key={item.label} className={className}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

const MANAGER_SCOPE_ROLES = new Set(['DEPT_HEAD', 'DIVISION_HEAD']);
const SALES_SCOPE_ROLES = new Set(['SALES_HEAD']);

function filterScopesByRoles(scopes, roleSet) {
  const list = Array.isArray(scopes) ? scopes : [];
  return list.filter((s) => s && roleSet.has(s.role));
}

/** 会社が複数なら会社＋部門、同社なら部門（なければ会社）で区別 */
function buildScopeTitle(scope, scopes) {
  if (!scope) return EMPTY_DISPLAY;
  const companies = new Set(
    scopes.map((s) => (s.affiliationCompany || '').trim()).filter(Boolean)
  );
  const multiCompany = companies.size > 1;
  const company = (scope.affiliationCompany || '').trim();
  const dept = (scope.departmentName || '').trim();
  const role = roleLabel(scope.role);
  let base;
  if (multiCompany) {
    base = [company, dept].filter(Boolean).join(' ／ ') || EMPTY_DISPLAY;
  } else {
    base = dept || company || EMPTY_DISPLAY;
  }
  const samePlaceCount = scopes.filter(
    (s) =>
      (s.affiliationCompany || '') === (scope.affiliationCompany || '') &&
      (s.departmentId || null) === (scope.departmentId || null)
  ).length;
  if (samePlaceCount > 1 && role) {
    return `${base}（${role}）`;
  }
  return base;
}

function ScopedStatusBlocks({ scopes, buildMetrics, columns = 4, renderAfter = null }) {
  const list = scopes.length > 0 ? scopes : [null];
  return (
    <div className={`mypage-status-scope-list${list.length > 1 ? ' is-multi' : ''}`}>
      {list.map((scope, index) => {
        const key = scope?.assignmentId ?? `fallback-${index}`;
        const title = scope ? buildScopeTitle(scope, scopes) : null;
        return (
          <div key={key} className="mypage-status-scope-block">
            {title ? (
              <div className="mypage-status-scope-head">
                <span className="mypage-status-scope-title">{title}</span>
                {scope?.primary ? <span className="mypage-status-scope-tag">本職</span> : null}
                {scope && !scope.primary ? <span className="mypage-status-scope-tag is-side">兼職</span> : null}
              </div>
            ) : null}
            <StatusMetricItems items={buildMetrics(scope)} columns={columns} />
            {renderAfter ? renderAfter(scope) : null}
          </div>
        );
      })}
    </div>
  );
}

const TIMESHEET_COLLECTION_BASE_METRICS = [
  { label: '回収対象', value: '準備中', preparing: true },
  { label: '未提出', value: '準備中', preparing: true },
  { label: '確認待ち', value: '準備中', preparing: true },
  { label: '確認済', value: '準備中', preparing: true },
];

const HR_STATUS_METRICS = [
  { label: '在籍社員', value: '準備中', preparing: true },
  { label: '今月入社', value: '準備中', preparing: true },
  { label: '退社予定', value: '準備中', preparing: true },
  { label: '要確認', value: '準備中', preparing: true },
];

const ATTENDANCE_CONFIRM_BASE_METRICS = [
  { label: '対象者', value: '準備中', preparing: true },
  { label: '未提出', value: '準備中', preparing: true },
  { label: '確認待ち', value: '準備中', preparing: true },
  { label: '確認済', value: '準備中', preparing: true },
];

function formatCountMetric(loading, value) {
  if (loading) return { value: '…', unit: '' };
  return { value: value ?? 0, unit: '名' };
}

function formatUtilizationMetric(loading, rate) {
  if (loading) return { value: '…', unit: '' };
  if (rate == null || Number.isNaN(Number(rate))) return { value: EMPTY_DISPLAY, unit: '' };
  return { value: Number(rate), unit: '%' };
}

const SALES_STATUS_METRICS = [
  { label: '担当社員', value: '準備中', preparing: true },
  { label: '稼働中', value: '準備中', preparing: true },
  { label: '待機中', value: '準備中', preparing: true },
  { label: '募集中案件', value: '準備中', preparing: true },
];

function StatusDetailButton() {
  return (
    <button
      type="button"
      className="btn btn-sm btn-outline-primary app-btn mypage-status-detail-btn"
      disabled
      title="準備中"
    >
      詳細表示
      <i className="bi bi-chevron-right" aria-hidden="true" />
    </button>
  );
}

/** W08 勤務表回収状況 — 人事全社（会社区分なし） */
export function TimesheetCollectionWidget() {
  const metrics = useMemo(
    () => [
      { label: '対象年月', value: formatYearMonthJa(new Date()) },
      ...TIMESHEET_COLLECTION_BASE_METRICS,
    ],
    []
  );

  return (
    <WidgetCard
      id="W08"
      title="勤務表回収状況"
      icon="bi-inbox"
      className="mypage-widget--status mypage-widget--timesheet"
      headerRight={<StatusDetailButton />}
    >
      <StatusMetricItems items={metrics} columns={5} />
    </WidgetCard>
  );
}

/** W10 人事管理状況 — 人事全社（会社区分なし） */
export function HrStatusWidget() {
  return (
    <WidgetCard id="W10" title="人事管理状況" icon="bi-people" className="mypage-widget--status">
      <StatusMetricItems items={HR_STATUS_METRICS} />
    </WidgetCard>
  );
}

/** W07 勤務確認状況 — 部長／事業部長。兼職は会社・部門で区分 */
export function AttendanceConfirmWidget({ scopes = [] }) {
  const managerScopes = useMemo(() => filterScopesByRoles(scopes, MANAGER_SCOPE_ROLES), [scopes]);
  const buildMetrics = useMemo(
    () => () => [{ label: '対象年月', value: formatYearMonthJa(new Date()) }, ...ATTENDANCE_CONFIRM_BASE_METRICS],
    []
  );

  return (
    <WidgetCard
      id="W07"
      title="勤務確認状況"
      icon="bi-clipboard-check"
      className="mypage-widget--status mypage-widget--timesheet"
      headerRight={<StatusDetailButton />}
    >
      <ScopedStatusBlocks scopes={managerScopes} buildMetrics={buildMetrics} columns={5} />
    </WidgetCard>
  );
}

function formatPeriod(startDate, endDate) {
  const start = startDate ? startDate.slice(0, 10) : '';
  const end = endDate ? endDate.slice(0, 10) : '';
  if (!start && !end) return EMPTY_DISPLAY;
  return `${start || EMPTY_DISPLAY} ～ ${end || EMPTY_DISPLAY}`;
}

function DeptExpiryList({ title, items }) {
  const list = Array.isArray(items) ? items : [];
  return (
    <div className="mypage-dept-expiry">
      <div className="mypage-dept-expiry-head">
        {title}
        <span className="mypage-dept-expiry-count">{list.length}名</span>
      </div>
      {list.length === 0 ? (
        <p className="mypage-widget-empty mb-0">該当する社員はいません</p>
      ) : (
        <ul className="mypage-dept-expiry-list mb-0">
          {list.map((row) => (
            <li key={`${row.employeeId}-${row.projectId || row.endDate}`} className="mypage-dept-expiry-item">
              <div className="mypage-dept-expiry-person">
                <Link to={`/employees/${row.employeeId}`} className="mypage-dept-expiry-name">
                  {dash(row.name)}
                </Link>
                <span className="mypage-dept-expiry-meta">
                  {[row.employeeCode, row.departmentName, row.position, row.employeeType, row.workStatus]
                    .filter(Boolean)
                    .join(' · ') || EMPTY_DISPLAY}
                </span>
              </div>
              <div className="mypage-dept-expiry-project">
                <div className="mypage-dept-expiry-project-name">{dash(row.projectName)}</div>
                <div className="mypage-dept-expiry-meta">
                  <span>{dash(row.clientName)}</span>
                  <span>{formatPeriod(row.startDate, row.endDate)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** W11 部門管理状況 — 部長／事業部長。兼職は会社・部門で区分 */
export function DeptStatusWidget({ scopes = [] }) {
  const managerScopes = useMemo(() => filterScopesByRoles(scopes, MANAGER_SCOPE_ROLES), [scopes]);
  const [statusByScope, setStatusByScope] = useState({});
  const [loading, setLoading] = useState(true);
  const [openKey, setOpenKey] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getMyPageDeptStatus()
      .then((result) => {
        if (cancelled) return;
        const next = {};
        (Array.isArray(result?.scopes) ? result.scopes : []).forEach((row) => {
          if (row?.assignmentId != null) {
            next[row.assignmentId] = row;
          }
        });
        setStatusByScope(next);
      })
      .catch(() => {
        if (!cancelled) setStatusByScope({});
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const buildMetrics = (scope) => {
    const row = scope?.assignmentId != null ? statusByScope[scope.assignmentId] : null;
    const members = formatCountMetric(loading, row?.memberCount);
    const working = formatCountMetric(loading, row?.workingCount);
    const standby = formatCountMetric(loading, row?.standbyCount);
    const utilization = formatUtilizationMetric(loading, row?.utilizationRate);
    const count3 = formatCountMetric(loading, row?.endingIn3MonthsCount);
    const count1 = formatCountMetric(loading, row?.endingIn1MonthCount);
    const key3 = `${scope?.assignmentId ?? 'none'}:3`;
    const key1 = `${scope?.assignmentId ?? 'none'}:1`;
    return [
      { label: '所属社員', ...members },
      { label: '稼働中', ...working },
      { label: '待機中', ...standby },
      { label: '稼働率', ...utilization },
      {
        label: '案件終了まで3ヶ月以内',
        ...count3,
        onClick: () => setOpenKey((current) => (current === key3 ? '' : key3)),
        active: openKey === key3,
      },
      {
        label: '案件終了まで1ヶ月以内',
        ...count1,
        onClick: () => setOpenKey((current) => (current === key1 ? '' : key1)),
        active: openKey === key1,
      },
    ];
  };

  const renderAfter = (scope) => {
    if (!scope?.assignmentId) return null;
    const row = statusByScope[scope.assignmentId];
    if (openKey === `${scope.assignmentId}:3`) {
      return <DeptExpiryList title="案件終了まで3ヶ月以内" items={row?.endingIn3Months} />;
    }
    if (openKey === `${scope.assignmentId}:1`) {
      return <DeptExpiryList title="案件終了まで1ヶ月以内" items={row?.endingIn1Month} />;
    }
    return null;
  };

  return (
    <WidgetCard
      id="W11"
      title="部門管理状況"
      icon="bi-building"
      className="mypage-widget--status"
    >
      <ScopedStatusBlocks
        scopes={managerScopes}
        buildMetrics={buildMetrics}
        columns={6}
        renderAfter={renderAfter}
      />
    </WidgetCard>
  );
}

/** W09 営業状況 — 営業。兼職は会社・部門で区分 */
export function SalesStatusWidget({ scopes = [] }) {
  const salesScopes = useMemo(() => filterScopesByRoles(scopes, SALES_SCOPE_ROLES), [scopes]);

  return (
    <WidgetCard id="W09" title="営業状況" icon="bi-graph-up-arrow" className="mypage-widget--status">
      <ScopedStatusBlocks
        scopes={salesScopes}
        buildMetrics={() => SALES_STATUS_METRICS}
        columns={4}
      />
    </WidgetCard>
  );
}

export const WIDGET_META = {
  W01: { title: 'お知らせ', icon: 'bi-megaphone' },
  W02: { title: '個人基本情報', icon: 'bi-person-vcard' },
  W03: { title: '有給休暇情報', icon: 'bi-calendar-heart' },
  W04: { title: '勤務登録', icon: 'bi-journal-check' },
  W05: { title: '各種申請', icon: 'bi-file-earmark-plus' },
  W06: { title: '参画情報', icon: 'bi-briefcase' },
  W07: { title: '勤務確認状況', icon: 'bi-clipboard-check' },
  W08: { title: '勤務表回収状況', icon: 'bi-inbox' },
  W09: { title: '営業状況', icon: 'bi-graph-up-arrow' },
  W10: { title: '人事管理状況', icon: 'bi-people' },
  W11: { title: '部門管理状況', icon: 'bi-building' },
};
