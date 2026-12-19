package jp.dispatch.employee.dto;

import java.util.List;

/** W11：本職／兼職スコープごとの部門管理状況 */
public record MyPageDeptStatusScopeDto(
        Long assignmentId,
        int memberCount,
        int workingCount,
        int standbyCount,
        Integer utilizationRate,
        int endingIn3MonthsCount,
        int endingIn1MonthCount,
        List<MyPageDeptExpiryEmployeeDto> endingIn3Months,
        List<MyPageDeptExpiryEmployeeDto> endingIn1Month
) {
}
