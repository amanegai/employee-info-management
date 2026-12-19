package jp.dispatch.employee.dto;

/**
 * MyPage 管理系 Widget 用の本職／兼職スコープ。
 * 営業・部長・事業部長の会社／部門区分に使用。人事は全社のため不要。
 */
public record MyPageManagementScopeDto(
        Long assignmentId,
        String role,
        String affiliationCompany,
        Long departmentId,
        String departmentName,
        boolean primary,
        int sortOrder
) {
}
