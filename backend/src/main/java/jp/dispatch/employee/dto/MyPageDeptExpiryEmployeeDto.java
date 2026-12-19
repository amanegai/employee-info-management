package jp.dispatch.employee.dto;

/** W11：案件終了が近い社員の基本情報と現行案件 */
public record MyPageDeptExpiryEmployeeDto(
        long employeeId,
        String employeeCode,
        String name,
        String departmentName,
        String position,
        String employeeType,
        String workStatus,
        String affiliationCompany,
        Long projectId,
        String projectName,
        String clientName,
        String assignmentStatus,
        String startDate,
        String endDate
) {
}
