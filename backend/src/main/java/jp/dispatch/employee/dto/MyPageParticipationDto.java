package jp.dispatch.employee.dto;

/** MyPage W06 参画情報 1 件（本人の現行配属） */
public record MyPageParticipationDto(
        long assignmentId,
        long projectId,
        String projectName,
        String clientName,
        String status,
        String startDate,
        String endDate,
        String ownerDisplayName,
        String workStatus
) {
}
