package jp.dispatch.employee.dto;

/** MyPage W01 お知らせ 1 件 */
public record MyPageNoticeItemDto(
        long id,
        String title,
        String createdAt,
        boolean unread
) {
}
