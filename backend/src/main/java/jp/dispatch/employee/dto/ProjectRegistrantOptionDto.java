package jp.dispatch.employee.dto;

/** 案件登録者の選択候補（営業・部長・事業部長） */
public record ProjectRegistrantOptionDto(
        long id,
        String displayName,
        String username
) {
}
