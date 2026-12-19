import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import AlignedJapaneseName from '../components/AlignedJapaneseName';
import AppFooter from '../components/AppFooter';
import PageHeader from '../components/PageHeader';
import SummaryCards from '../components/SummaryCards';
import {
  ApplicationWidget,
  AttendanceConfirmWidget,
  AttendanceRegisterWidget,
  DeptStatusWidget,
  HrStatusWidget,
  NoticeWidget,
  PaidLeaveWidget,
  ParticipationWidget,
  PersonalWidget,
  SalesStatusWidget,
  TimesheetCollectionWidget,
} from '../components/mypage/MyPageWidgets';
import { useAppMessage } from '../context/MessageContext';
import { EMPTY_DISPLAY } from '../utils';

function InfoCell({ label, value }) {
  const empty = value == null || value === '';
  return (
    <div className="detail-info-cell">
      <div className="detail-info-label mypage-info-label-row">
        <span>{label}</span>
      </div>
      <div className={`detail-info-value${empty ? ' is-empty' : ''}`}>
        {empty ? EMPTY_DISPLAY : value}
      </div>
    </div>
  );
}

function formatDays(n) {
  if (n == null || Number.isNaN(Number(n))) return EMPTY_DISPLAY;
  const v = Number(n);
  return Number.isInteger(v) ? `${v}.0` : String(v);
}

/** 管理者向け：個人情報（折りたたみ）。有給は実残を表示 */
function AdminPersonalSection({ data, defaultOpen = false }) {
  return (
    <details className="mypage-personal-details" open={defaultOpen}>
      <summary className="mypage-personal-summary">
        <i className="bi bi-person-vcard" aria-hidden="true" />
        個人情報
        <span className="mypage-personal-summary-hint">基本情報・写真</span>
      </summary>
      <div className="detail-summary-card mb-0 mypage-summary-card mt-3">
        <div className="detail-summary-hero">
          <div className="detail-summary-hero-text">
            {data.employeeLinked ? (
              <AlignedJapaneseName name={data.name || data.displayName} kana={data.nameKana} />
            ) : (
              <>
                <h2 className="detail-employee-name">{data.displayName || data.username}</h2>
                <div className="detail-employee-kana text-muted">社員マスタ未連携</div>
              </>
            )}
          </div>
        </div>
        <div className="detail-summary-body">
          <div className="row g-4 align-items-start">
            <div className="col">
              <div className="row g-3 detail-summary-fields">
                {data.employeeLinked ? (
                  <>
                    <div className="col-md-4">
                      <InfoCell label="社員番号" value={data.employeeCode} />
                    </div>
                    <div className="col-md-4">
                      <InfoCell label="社員種別" value={data.employeeType} />
                    </div>
                    <div className="col-md-4">
                      <InfoCell label="所属会社" value={data.affiliationCompany} />
                    </div>
                    <div className="col-md-4">
                      <InfoCell label="所属部門" value={data.departmentName} />
                    </div>
                    <div className="col-md-4">
                      <InfoCell label="役職" value={data.position} />
                    </div>
                    <div className="col-md-4">
                      <InfoCell label="メール" value={data.email} />
                    </div>
                    <div className="col-md-4">
                      <InfoCell label="電話" value={data.phone} />
                    </div>
                    <div className="col-md-4">
                      <InfoCell
                        label="有給残（今年度）"
                        value={
                          data.paidLeaveEligible === false
                            ? '対象外'
                            : data.paidLeaveCurrentYearRemaining == null
                              ? EMPTY_DISPLAY
                              : formatDays(data.paidLeaveCurrentYearRemaining)
                        }
                      />
                    </div>
                    <div className="col-md-4">
                      <InfoCell
                        label="有給残（前年度）"
                        value={
                          data.paidLeaveEligible === false
                            ? '対象外'
                            : data.paidLeavePreviousYearRemaining == null
                              ? EMPTY_DISPLAY
                              : formatDays(data.paidLeavePreviousYearRemaining)
                        }
                      />
                    </div>
                  </>
                ) : (
                  <div className="col-12">
                    <div className="mypage-unlinked-note">
                      <i className="bi bi-info-circle" aria-hidden="true" />
                      <span>社員マスタとの連携がまだありません。</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="col-auto">
              <div className="detail-photo-box">
                {data.photoUrl ? (
                  <img src={data.photoUrl} alt="個人写真" className="detail-photo-img" />
                ) : (
                  <div className="detail-photo-placeholder">
                    <i className="bi bi-person-bounding-box" />
                    <span>個人写真</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </details>
  );
}

function AttentionCard({ to, label, count, icon, variant, hint }) {
  const urgent = count > 0;
  const className = `mypage-attention-card mypage-attention-card--${variant}${urgent ? ' is-urgent' : ''}${to ? '' : ' is-static'}`;
  const content = (
    <>
      <div className={`mypage-attention-icon mypage-attention-icon--${variant}`} aria-hidden="true">
        <i className={`bi ${icon}`} />
      </div>
      <div className="mypage-attention-body">
        <div className="mypage-attention-label">{label}</div>
        <div className="mypage-attention-count">
          {count}
          <span className="mypage-attention-unit">件</span>
        </div>
        {hint && <div className="mypage-attention-hint">{hint}</div>}
      </div>
      {to && <i className="bi bi-chevron-right mypage-attention-chevron" aria-hidden="true" />}
    </>
  );
  if (!to) {
    return <div className={className}>{content}</div>;
  }
  return (
    <Link to={to} className={className}>
      {content}
    </Link>
  );
}

function AdminDashboard({ overview, displayName }) {
  const personnelSummary = {
    activeCount: overview.activeCount ?? 0,
    workingCount: overview.workingCount ?? 0,
    standbyCount: overview.standbyCount ?? 0,
    endingThisMonthCount: overview.endingThisMonthCount ?? 0,
    companies: overview.companies ?? [],
  };

  return (
    <>
      <div className="mypage-admin-hero mb-3">
        <div className="mypage-admin-hero-text">
          <div className="mypage-admin-eyebrow">管理者ワークスペース</div>
          <h2 className="mypage-admin-title">{displayName || '管理者'} さん、今日の確認ポイント</h2>
          <p className="mypage-admin-lead mb-0">未処理の対応と人員状況を先に確認できます。</p>
        </div>
      </div>

      <section className="mb-4" aria-label="要対応">
        <div className="mypage-section-title">
          <i className="bi bi-exclamation-triangle" aria-hidden="true" />
          要対応
        </div>
        <div className="row g-3">
          <div className="col-12 col-md-6 col-xl-3">
            <AttentionCard
              to="/assignment-cancel-followups"
              label="配属取消フォロー"
              count={overview.cancelFollowupOpenCount ?? 0}
              icon="bi-exclamation-triangle"
              variant="danger"
              hint="未完了のフォロー"
            />
          </div>
          <div className="col-12 col-md-6 col-xl-3">
            <AttentionCard
              to="/bp-help-requests"
              label="BP求援"
              count={overview.bpHelpOpenCount ?? 0}
              icon="bi-people"
              variant="warning"
              hint="募集中の求援"
            />
          </div>
          <div className="col-12 col-md-6 col-xl-3">
            <AttentionCard
              to="/employee-status/suggestions"
              label="状態提案"
              count={overview.statusSuggestionPendingCount ?? 0}
              icon="bi-arrow-repeat"
              variant="primary"
              hint="承認待ち"
            />
          </div>
          <div className="col-12 col-md-6 col-xl-3">
            <AttentionCard
              label="未読通知"
              count={overview.notificationUnreadCount ?? 0}
              icon="bi-bell"
              variant="neutral"
              hint="右上の通知ベルから確認"
            />
          </div>
        </div>
      </section>

      <section className="mb-4" aria-label="人員状況">
        <div className="mypage-section-title">
          <i className="bi bi-people-fill" aria-hidden="true" />
          人員状況
        </div>
        <SummaryCards summary={personnelSummary} loading={false} interactive={false} />
      </section>

      <section className="mb-4" aria-label="管理ショートカット">
        <div className="mypage-section-title">
          <i className="bi bi-grid-1x2" aria-hidden="true" />
          管理ショートカット
        </div>
        <div className="mypage-admin-shortcuts">
          <Link to="/users" className="mypage-admin-shortcut">
            <i className="bi bi-person-gear" aria-hidden="true" />
            ユーザー管理
          </Link>
          <Link to="/admin/master-import" className="mypage-admin-shortcut">
            <i className="bi bi-database-up" aria-hidden="true" />
            マスタ一括登録
          </Link>
          <Link to="/admin/audit-logs" className="mypage-admin-shortcut">
            <i className="bi bi-journal-text" aria-hidden="true" />
            監査ログ
          </Link>
          <Link to="/employees" className="mypage-admin-shortcut">
            <i className="bi bi-list-ul" aria-hidden="true" />
            社員一覧
          </Link>
        </div>
      </section>
    </>
  );
}

function renderPortalWidget(id, data) {
  switch (id) {
    case 'W01':
      return (
        <NoticeWidget
          key={id}
          notices={data.notices}
          noticesReadable={Boolean(data.noticesReadable)}
        />
      );
    case 'W02':
      return <PersonalWidget key={id} data={data} />;
    case 'W03':
      return <PaidLeaveWidget key={id} />;
    case 'W04':
      return <AttendanceRegisterWidget key={id} />;
    case 'W05':
      return <ApplicationWidget key={id} paidLeaveEligible={data.paidLeaveEligible} />;
    case 'W06':
      return (
        <ParticipationWidget
          key={id}
          items={data.participations}
          workStatus={data.workStatus}
        />
      );
    case 'W07':
      return <AttendanceConfirmWidget key={id} scopes={data.managementScopes} />;
    case 'W08':
      return <TimesheetCollectionWidget key={id} />;
    case 'W09':
      return <SalesStatusWidget key={id} scopes={data.managementScopes} />;
    case 'W10':
      return <HrStatusWidget key={id} />;
    case 'W11':
      return <DeptStatusWidget key={id} scopes={data.managementScopes} />;
    default:
      return null;
  }
}

/** 非管理者向け Widget ポータル */
function MyPagePortal({ data }) {
  const widgets = useMemo(
    () => (Array.isArray(data.visibleWidgets) ? data.visibleWidgets : []),
    [data.visibleWidgets]
  );
  const hasW02 = widgets.includes('W02');
  const hasW03 = widgets.includes('W03');
  const rest = widgets.filter((id) => id !== 'W01' && id !== 'W02' && id !== 'W03');

  return (
    <div className="mypage-portal">
      {widgets.includes('W01') && (
        <div className="mypage-portal-row">{renderPortalWidget('W01', data)}</div>
      )}

      {(hasW02 || hasW03) && (
        <div className={`mypage-portal-split${hasW02 && hasW03 ? '' : ' is-single'}`}>
          {hasW02 && <div className="mypage-portal-split-main">{renderPortalWidget('W02', data)}</div>}
          {hasW03 && <div className="mypage-portal-split-side">{renderPortalWidget('W03', data)}</div>}
        </div>
      )}

      {rest.map((id) => (
        <div key={id} className="mypage-portal-row">
          {renderPortalWidget(id, data)}
        </div>
      ))}
    </div>
  );
}

export default function MyPagePage() {
  const { showMessage } = useAppMessage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getMyPage()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) showMessage(err.message || 'MyPageの取得に失敗しました', 'danger');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showMessage]);

  const isAdminView = Boolean(data?.adminOverview);

  return (
    <div className="container-fluid py-4 px-3 px-lg-5 list-page mypage-page">
      <PageHeader
        guideId="mypage"
        icon={isAdminView ? 'bi-speedometer2' : 'bi-person-badge'}
        title="MyPage"
        lead={
          isAdminView
            ? '運用状況の確認と管理操作の入口'
            : 'ご自身の情報や業務状況を確認できます'
        }
      />

      {loading ? (
        <div className="page-state-panel">
          <div className="spinner-border text-primary" role="status" />
          <p className="mt-3 mb-0">読み込み中…</p>
        </div>
      ) : !data ? (
        <div className="page-state-panel">
          <i className="bi bi-exclamation-circle page-state-panel-icon" aria-hidden="true" />
          <p className="mb-0">情報を表示できません。</p>
        </div>
      ) : isAdminView ? (
        <>
          <AdminDashboard
            overview={data.adminOverview}
            displayName={data.displayName || data.username}
          />
          <AdminPersonalSection data={data} defaultOpen={false} />
        </>
      ) : (
        <MyPagePortal data={data} />
      )}

      <AppFooter />
    </div>
  );
}
