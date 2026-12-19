package jp.dispatch.employee.service;

import jp.dispatch.employee.auth.AppUserDetails;
import jp.dispatch.employee.auth.AuthRoles;
import jp.dispatch.employee.auth.DataScopeService;
import jp.dispatch.employee.auth.SecurityService;
import jp.dispatch.employee.config.DatabaseDialect;
import jp.dispatch.employee.dto.AppNotificationDto;
import jp.dispatch.employee.dto.CompanySummaryDto;
import jp.dispatch.employee.dto.EmployeeDetailDto;
import jp.dispatch.employee.dto.EmployeeDetailDto.PersonalDto;
import jp.dispatch.employee.dto.EmployeeDto;
import jp.dispatch.employee.dto.AuthUserAssignmentDto;
import jp.dispatch.employee.dto.MyPageAdminOverviewDto;
import jp.dispatch.employee.dto.MyPageDeptExpiryEmployeeDto;
import jp.dispatch.employee.dto.MyPageDeptStatusDto;
import jp.dispatch.employee.dto.MyPageDeptStatusScopeDto;
import jp.dispatch.employee.dto.MyPageDto;
import jp.dispatch.employee.dto.MyPageManagementScopeDto;
import jp.dispatch.employee.dto.MyPageNoticeItemDto;
import jp.dispatch.employee.dto.MyPageParticipationDto;
import jp.dispatch.employee.dto.PaidLeaveBalanceDto;
import jp.dispatch.employee.dto.SummaryDto;
import jp.dispatch.employee.model.AffiliationCompanies;
import jp.dispatch.employee.repository.AppNotificationRepository;
import jp.dispatch.employee.repository.AssignmentCancelFollowupRepository;
import jp.dispatch.employee.repository.AuthUserRepository;
import jp.dispatch.employee.repository.DispatchProjectRepository;
import jp.dispatch.employee.repository.EmployeeDetailRepository;
import jp.dispatch.employee.repository.EmployeeRepository;
import jp.dispatch.employee.repository.EmployeeStatusSuggestionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class MyPageService {

    private static final int NOTICE_LIMIT = 3;

    private final SecurityService securityService;
    private final EmployeeRepository employeeRepository;
    private final EmployeeDetailRepository employeeDetailRepository;
    private final AssignmentCancelFollowupRepository cancelFollowupRepository;
    private final DispatchProjectRepository projectRepository;
    private final EmployeeStatusSuggestionRepository statusSuggestionRepository;
    private final AppNotificationRepository notificationRepository;
    private final AuthUserRepository authUserRepository;
    private final PaidLeaveBalanceService paidLeaveBalanceService;
    private final DataScopeService dataScopeService;
    private final DatabaseDialect dialect;
    private final JdbcTemplate jdbc;

    private static final Set<String> MANAGEMENT_SCOPE_ROLES = Set.of(
            AuthRoles.SALES_HEAD,
            AuthRoles.DEPT_HEAD,
            AuthRoles.DIVISION_HEAD
    );

    public MyPageService(
            SecurityService securityService,
            EmployeeRepository employeeRepository,
            EmployeeDetailRepository employeeDetailRepository,
            AssignmentCancelFollowupRepository cancelFollowupRepository,
            DispatchProjectRepository projectRepository,
            EmployeeStatusSuggestionRepository statusSuggestionRepository,
            AppNotificationRepository notificationRepository,
            AuthUserRepository authUserRepository,
            PaidLeaveBalanceService paidLeaveBalanceService,
            DataScopeService dataScopeService,
            DatabaseDialect dialect,
            JdbcTemplate jdbc
    ) {
        this.securityService = securityService;
        this.employeeRepository = employeeRepository;
        this.employeeDetailRepository = employeeDetailRepository;
        this.cancelFollowupRepository = cancelFollowupRepository;
        this.projectRepository = projectRepository;
        this.statusSuggestionRepository = statusSuggestionRepository;
        this.notificationRepository = notificationRepository;
        this.authUserRepository = authUserRepository;
        this.paidLeaveBalanceService = paidLeaveBalanceService;
        this.dataScopeService = dataScopeService;
        this.dialect = dialect;
        this.jdbc = jdbc;
    }

    /**
     * W11：本職／兼職スコープごとに、現行案件が 3 ヶ月以内／1 ヶ月以内に終了する社員。
     */
    public MyPageDeptStatusDto getDeptStatus() {
        AppUserDetails user = securityService.currentUser();
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "ログインが必要です");
        }
        if (!securityService.hasAnyRole(AuthRoles.DEPT_HEAD, AuthRoles.DIVISION_HEAD)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "部門管理状況を閲覧できません");
        }
        List<MyPageManagementScopeDto> scopes = loadManagementScopes(user.getId()).stream()
                .filter(scope -> AuthRoles.DEPT_HEAD.equals(scope.role())
                        || AuthRoles.DIVISION_HEAD.equals(scope.role()))
                .toList();
        LocalDate today = LocalDate.now();
        String todayIso = today.toString();
        String in1Month = today.plusMonths(1).toString();
        String in3Months = today.plusMonths(3).toString();
        List<MyPageDeptStatusScopeDto> result = new ArrayList<>();
        for (MyPageManagementScopeDto scope : scopes) {
            DeptHeadcount headcount = countDeptHeadcount(scope);
            List<MyPageDeptExpiryEmployeeDto> endingIn3Months = findEmployeesEndingBy(
                    scope, todayIso, in3Months
            );
            List<MyPageDeptExpiryEmployeeDto> endingIn1Month = endingIn3Months.stream()
                    .filter(row -> endsOnOrBefore(row.endDate(), in1Month))
                    .toList();
            result.add(new MyPageDeptStatusScopeDto(
                    scope.assignmentId(),
                    headcount.memberCount(),
                    headcount.workingCount(),
                    headcount.standbyCount(),
                    headcount.utilizationRate(),
                    endingIn3Months.size(),
                    endingIn1Month.size(),
                    endingIn3Months,
                    endingIn1Month
            ));
        }
        return new MyPageDeptStatusDto(List.copyOf(result));
    }

    public MyPageDto getCurrent() {
        AppUserDetails user = securityService.currentUser();
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "ログインが必要です");
        }

        // 管理者は専用 MyPage（既存ダッシュボード）。Widget ポータルは使わない。
        if (securityService.hasRole(AuthRoles.ADMIN)) {
            return buildAdminMyPage(user);
        }

        List<String> visibleWidgets = resolveVisibleWidgets(user.getRoles());
        boolean noticesReadable = canReadNotices(user.getRoles());
        List<MyPageNoticeItemDto> notices = noticesReadable
                ? loadNotices(user.getId())
                : List.of();
        List<MyPageManagementScopeDto> managementScopes = loadManagementScopes(user.getId());

        Long employeeId = user.getEmployeeId();
        if (employeeId == null) {
            return unlinkedPortal(user, visibleWidgets, notices, noticesReadable, managementScopes);
        }

        EmployeeDto employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "連携されている社員情報が見つかりません"
                ));
        EmployeeDetailDto detail = employeeDetailRepository.findDetail(employeeId).orElse(null);
        PersonalDto personal = detail != null ? detail.personal() : null;

        boolean paidLeaveEligible = PaidLeaveBalanceService.isEligibleEmployeeType(employee.employeeType());
        // W03 の表示有無はロールマトリクス（FREELANCER は元々含まない）。
        // 非対象属性は Widget 内で「対象外」、台帳なしは「未登録」とする。

        PaidLeaveBalanceDto paidLeave = null;
        Integer currentYear = null;
        Integer previousYear = null;
        Integer paidLeaveRemaining = null;
        String nextExpireDate = null;
        Integer nextExpireDays = null;
        if (paidLeaveEligible && visibleWidgets.contains("W03")) {
            paidLeave = paidLeaveBalanceService.ensureBalance(employeeId).orElse(null);
            if (paidLeave != null) {
                currentYear = paidLeave.currentYearRemaining();
                previousYear = paidLeave.previousYearRemaining();
                paidLeaveRemaining = paidLeave.totalRemaining();
                ExpireInfo expire = deriveNextExpire(paidLeave, LocalDate.now());
                nextExpireDate = expire.date();
                nextExpireDays = expire.days();
            }
        }

        List<MyPageParticipationDto> participations = visibleWidgets.contains("W06")
                ? findCurrentParticipations(employeeId, employee.workStatus())
                : List.of();

        return new MyPageDto(
                user.getUsername(),
                user.getDisplayName(),
                user.getRoles(),
                true,
                employee.id(),
                employee.employeeCode(),
                employee.name(),
                employee.nameKana() != null && !employee.nameKana().isBlank()
                        ? employee.nameKana()
                        : (personal != null ? personal.furigana() : null),
                employee.departmentName(),
                employee.affiliationCompany(),
                employee.position(),
                employee.employeeType(),
                employee.workStatus(),
                personal != null ? personal.photoUrl() : null,
                personal != null ? personal.email() : null,
                personal != null ? personal.phone() : null,
                personal != null ? personal.nearestStation() : null,
                paidLeaveEligible,
                currentYear,
                previousYear,
                paidLeaveRemaining,
                nextExpireDate,
                nextExpireDays,
                null,
                visibleWidgets,
                notices,
                noticesReadable,
                participations,
                managementScopes
        );
    }

    private MyPageDto buildAdminMyPage(AppUserDetails user) {
        MyPageAdminOverviewDto adminOverview = buildAdminOverview(user.getId());
        Long employeeId = user.getEmployeeId();
        if (employeeId == null) {
            return new MyPageDto(
                    user.getUsername(),
                    user.getDisplayName(),
                    user.getRoles(),
                    false,
                    null, null, null, null, null, null, null, null, null, null, null, null, null,
                    null, null, null, null, null, null,
                    adminOverview,
                    List.of(),
                    List.of(),
                    false,
                    List.of(),
                    List.of()
            );
        }
        EmployeeDto employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "連携されている社員情報が見つかりません"
                ));
        EmployeeDetailDto detail = employeeDetailRepository.findDetail(employeeId).orElse(null);
        PersonalDto personal = detail != null ? detail.personal() : null;
        boolean paidLeaveEligible = PaidLeaveBalanceService.isEligibleEmployeeType(employee.employeeType());
        PaidLeaveBalanceDto paidLeave = paidLeaveEligible
                ? paidLeaveBalanceService.ensureBalance(employeeId).orElse(null)
                : null;
        Integer currentYear = paidLeave != null ? paidLeave.currentYearRemaining() : null;
        Integer previousYear = paidLeave != null ? paidLeave.previousYearRemaining() : null;
        Integer paidLeaveRemaining = paidLeave != null ? paidLeave.totalRemaining() : null;
        ExpireInfo expire = paidLeave != null
                ? deriveNextExpire(paidLeave, LocalDate.now())
                : new ExpireInfo(null, null);
        return new MyPageDto(
                user.getUsername(),
                user.getDisplayName(),
                user.getRoles(),
                true,
                employee.id(),
                employee.employeeCode(),
                employee.name(),
                employee.nameKana() != null && !employee.nameKana().isBlank()
                        ? employee.nameKana()
                        : (personal != null ? personal.furigana() : null),
                employee.departmentName(),
                employee.affiliationCompany(),
                employee.position(),
                employee.employeeType(),
                employee.workStatus(),
                personal != null ? personal.photoUrl() : null,
                personal != null ? personal.email() : null,
                personal != null ? personal.phone() : null,
                personal != null ? personal.nearestStation() : null,
                paidLeaveEligible,
                currentYear,
                previousYear,
                paidLeaveRemaining,
                expire.date(),
                expire.days(),
                adminOverview,
                List.of(),
                List.of(),
                false,
                List.of(),
                List.of()
        );
    }

    private MyPageDto unlinkedPortal(
            AppUserDetails user,
            List<String> visibleWidgets,
            List<MyPageNoticeItemDto> notices,
            boolean noticesReadable,
            List<MyPageManagementScopeDto> managementScopes
    ) {
        // 社員未連携時は有給・参画データなし。W03 はマトリクス通り残し UI で「未登録」。
        return new MyPageDto(
                user.getUsername(),
                user.getDisplayName(),
                user.getRoles(),
                false,
                null, null, null, null, null, null, null, null, null, null, null, null, null,
                null, null, null, null, null, null,
                null,
                visibleWidgets,
                notices,
                noticesReadable,
                List.of(),
                managementScopes
        );
    }

    private List<MyPageManagementScopeDto> loadManagementScopes(long userId) {
        List<AuthUserAssignmentDto> assignments = authUserRepository.findAssignmentDtos(userId);
        if (assignments == null || assignments.isEmpty()) {
            return List.of();
        }
        List<MyPageManagementScopeDto> scopes = new ArrayList<>();
        for (AuthUserAssignmentDto row : assignments) {
            if (row == null || row.role() == null || !MANAGEMENT_SCOPE_ROLES.contains(row.role())) {
                continue;
            }
            scopes.add(new MyPageManagementScopeDto(
                    row.id(),
                    row.role(),
                    row.affiliationCompany(),
                    row.departmentId(),
                    row.departmentName(),
                    row.primary(),
                    row.sortOrder()
            ));
        }
        return List.copyOf(scopes);
    }

    /**
     * ロール別デフォルト Widget。多ロールは和集合。ADMIN は呼び出し側で除外済み。
     */
    static List<String> resolveVisibleWidgets(List<String> roles) {
        if (roles == null || roles.isEmpty()) {
            return List.of();
        }
        Set<String> widgets = new LinkedHashSet<>();
        for (String role : roles) {
            if (role == null) {
                continue;
            }
            switch (role) {
                case AuthRoles.EMPLOYEE, AuthRoles.CONTRACT ->
                        widgets.addAll(List.of("W01", "W02", "W03", "W04", "W05", "W06"));
                case AuthRoles.FREELANCER ->
                        widgets.addAll(List.of("W01", "W02", "W04", "W05", "W06"));
                case AuthRoles.SALES_HEAD ->
                        widgets.addAll(List.of("W01", "W02", "W03", "W05", "W09"));
                case AuthRoles.HR ->
                        widgets.addAll(List.of("W01", "W02", "W03", "W05", "W08", "W10"));
                case AuthRoles.DEPT_HEAD, AuthRoles.DIVISION_HEAD ->
                        widgets.addAll(List.of("W01", "W02", "W03", "W04", "W05", "W06", "W07", "W11"));
                default -> {
                    // 未知ロールは追加しない
                }
            }
        }
        return List.copyOf(widgets);
    }

    static boolean canReadNotices(List<String> roles) {
        if (roles == null) {
            return false;
        }
        return roles.contains(AuthRoles.HR) || roles.contains(AuthRoles.SALES_HEAD);
    }

    private List<MyPageNoticeItemDto> loadNotices(long userId) {
        List<AppNotificationDto> rows = notificationRepository.findForRecipient(userId, false, NOTICE_LIMIT);
        List<MyPageNoticeItemDto> items = new ArrayList<>(rows.size());
        for (AppNotificationDto row : rows) {
            items.add(new MyPageNoticeItemDto(row.id(), row.title(), row.createdAt(), row.unread()));
        }
        return List.copyOf(items);
    }

    /**
     * 所属社員＝退職以外。稼働中／待機中は既存サマリーと同じ work_status。
     * 稼働率＝稼働中 ÷ 所属社員。分母 0 は null（画面は —）。
     */
    private DeptHeadcount countDeptHeadcount(MyPageManagementScopeDto scope) {
        var sql = new StringBuilder("""
                SELECT
                    COALESCE(SUM(CASE WHEN e.work_status <> '退職' THEN 1 ELSE 0 END), 0) AS member_count,
                    COALESCE(SUM(CASE WHEN e.work_status = '稼働中' THEN 1 ELSE 0 END), 0) AS working_count,
                    COALESCE(SUM(CASE WHEN e.work_status = '待機中' THEN 1 ELSE 0 END), 0) AS standby_count
                FROM employee e
                WHERE 1=1
                """);
        var params = new ArrayList<Object>();
        appendDeptScopeFilters(sql, params, scope);
        return jdbc.query(
                sql.toString(),
                rs -> {
                    if (!rs.next()) {
                        return new DeptHeadcount(0, 0, 0, null);
                    }
                    int members = rs.getInt("member_count");
                    int working = rs.getInt("working_count");
                    int standby = rs.getInt("standby_count");
                    Integer rate = members > 0 ? (int) Math.round(working * 100.0 / members) : null;
                    return new DeptHeadcount(members, working, standby, rate);
                },
                params.toArray()
        );
    }

    private void appendDeptScopeFilters(
            StringBuilder sql,
            List<Object> params,
            MyPageManagementScopeDto scope
    ) {
        List<Long> departmentIds = dataScopeService.visibleDepartmentIdsForAssignment(
                scope.role(),
                scope.departmentId()
        );
        if (departmentIds == null || departmentIds.isEmpty()) {
            sql.append(" AND 1=0");
        } else {
            sql.append(" AND e.department_id IN (");
            sql.append("?,".repeat(departmentIds.size()));
            sql.setLength(sql.length() - 1);
            sql.append(")");
            params.addAll(departmentIds);
        }
        String company = scope.affiliationCompany();
        if (company != null && !company.isBlank()) {
            sql.append(" AND e.affiliation_company = ?");
            params.add(company.trim());
        }
    }

    private List<MyPageDeptExpiryEmployeeDto> findEmployeesEndingBy(
            MyPageManagementScopeDto scope,
            String todayIso,
            String horizonIso
    ) {
        var sql = new StringBuilder("""
                SELECT e.id AS employee_id, e.employee_code, e.name, d.name AS department_name,
                       e.position, e.employee_type, e.work_status, e.affiliation_company,
                       a.project_id, a.project_name, a.client_name, a.status AS assignment_status,
                       a.start_date, a.end_date
                FROM employee e
                LEFT JOIN department d ON d.id = e.department_id
                INNER JOIN employee_project_assignment a ON a.employee_id = e.id
                WHERE e.work_status <> '退職'
                  AND a.is_primary = 1
                  AND a.status = 'ACTIVE'
                  AND a.end_date IS NOT NULL
                  AND TRIM(a.end_date) <> ''
                """);
        var params = new ArrayList<Object>();
        sql.append(" AND ").append(dialect.textDateGreaterOrEqualParam("a.end_date"));
        params.add(todayIso);
        sql.append(" AND ").append(dialect.textDateLessOrEqualParam("a.end_date"));
        params.add(horizonIso);
        appendDeptScopeFilters(sql, params, scope);
        sql.append(" ORDER BY a.end_date, e.employee_code");
        return jdbc.query(
                sql.toString(),
                (rs, rowNum) -> new MyPageDeptExpiryEmployeeDto(
                        rs.getLong("employee_id"),
                        rs.getString("employee_code"),
                        rs.getString("name"),
                        rs.getString("department_name"),
                        rs.getString("position"),
                        rs.getString("employee_type"),
                        rs.getString("work_status"),
                        rs.getString("affiliation_company"),
                        rs.getObject("project_id") != null ? rs.getLong("project_id") : null,
                        rs.getString("project_name"),
                        rs.getString("client_name"),
                        rs.getString("assignment_status"),
                        rs.getString("start_date"),
                        rs.getString("end_date")
                ),
                params.toArray()
        );
    }

    private List<MyPageParticipationDto> findCurrentParticipations(long employeeId, String workStatus) {
        return jdbc.query(
                """
                SELECT a.id, a.project_id, a.project_name, a.client_name, a.status,
                       a.start_date, a.end_date, au.display_name AS owner_display_name
                FROM employee_project_assignment a
                LEFT JOIN dispatch_project p ON p.id = a.project_id
                LEFT JOIN auth_user au ON au.id = COALESCE(p.owner_user_id, p.created_by)
                WHERE a.employee_id = ?
                  AND a.status IN ('PLANNED', 'ACTIVE')
                ORDER BY a.start_date DESC NULLS LAST, a.id DESC
                """,
                (rs, rowNum) -> new MyPageParticipationDto(
                        rs.getLong("id"),
                        rs.getLong("project_id"),
                        rs.getString("project_name"),
                        rs.getString("client_name"),
                        rs.getString("status"),
                        rs.getString("start_date"),
                        rs.getString("end_date"),
                        rs.getString("owner_display_name"),
                        workStatus
                ),
                employeeId
        );
    }

    /**
     * 次回失効：前年度残があれば前年度付与日+2年、なければ今年度付与日+2年。
     * MyPage では表示用に派生するのみ（付与・消滅ルールの再計算はしない）。
     */
    static ExpireInfo deriveNextExpire(PaidLeaveBalanceDto balance, LocalDate asOf) {
        if (balance == null || asOf == null) {
            return new ExpireInfo(null, null);
        }
        int previous = Math.max(0, balance.previousYearRemaining());
        int current = Math.max(0, balance.currentYearRemaining());
        if (previous > 0 && balance.previousGrantDate() != null) {
            LocalDate expire = balance.previousGrantDate().plusYears(2);
            if (!expire.isBefore(asOf)) {
                return new ExpireInfo(expire.toString(), previous);
            }
        }
        if (current > 0 && balance.currentGrantDate() != null) {
            LocalDate expire = balance.currentGrantDate().plusYears(2);
            if (!expire.isBefore(asOf)) {
                return new ExpireInfo(expire.toString(), current);
            }
        }
        return new ExpireInfo(null, null);
    }

    private MyPageAdminOverviewDto buildAdminOverview(long userId) {
        List<CompanySummaryDto> companies = new ArrayList<>();
        long totalActive = 0;
        long totalWorking = 0;
        long totalStandby = 0;
        long totalEnding = 0;
        for (String company : AffiliationCompanies.ALL) {
            SummaryDto one = employeeRepository.fetchSummary(null, List.of(company));
            companies.add(new CompanySummaryDto(
                    company,
                    false,
                    one.activeCount(),
                    one.workingCount(),
                    one.standbyCount(),
                    one.endingThisMonthCount()
            ));
            totalActive += one.activeCount();
            totalWorking += one.workingCount();
            totalStandby += one.standbyCount();
            totalEnding += one.endingThisMonthCount();
        }
        int cancelFollowupOpenCount = cancelFollowupRepository.countOpenVisible(userId, true);
        int bpHelpOpenCount = projectRepository.countOpenBpHelpRequests();
        int statusSuggestionPendingCount = statusSuggestionRepository.findByStatus("PENDING").size();
        int notificationUnreadCount = notificationRepository.countUnread(userId);
        return new MyPageAdminOverviewDto(
                totalActive,
                totalWorking,
                totalStandby,
                totalEnding,
                companies,
                cancelFollowupOpenCount,
                bpHelpOpenCount,
                statusSuggestionPendingCount,
                notificationUnreadCount
        );
    }

    private static boolean endsOnOrBefore(String endDate, String horizonIso) {
        if (endDate == null || endDate.isBlank() || horizonIso == null) {
            return false;
        }
        String normalized = endDate.trim().replace('/', '-');
        if (normalized.length() >= 10) {
            normalized = normalized.substring(0, 10);
        }
        return normalized.compareTo(horizonIso) <= 0;
    }

    record ExpireInfo(String date, Integer days) {
    }

    private record DeptHeadcount(
            int memberCount,
            int workingCount,
            int standbyCount,
            Integer utilizationRate
    ) {
    }
}
