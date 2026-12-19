package jp.dispatch.employee.dto;

public record DispatchProjectSaveRequest(
        Long clientId,
        String clientName,
        String projectName,
        String projectText,
        String requiredSkills,
        String optionalSkills,
        Integer billingUnitPrice,
        String billingPriceLabel,
        String workLocation,
        String expectedStartDate,
        String expectedEndDate,
        Integer headcountRequired,
        Boolean headcountUnlimited,
        String projectRole,
        String interviewRounds,
        String projectGrade,
        Long ownerUserId,
        /** 案件登録者（営業・部長・事業部長のユーザー） */
        Long createdBy,
        String notes,
        String periodNotes,
        Integer version
) {
}
