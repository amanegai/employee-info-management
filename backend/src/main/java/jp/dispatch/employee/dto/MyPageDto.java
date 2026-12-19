package jp.dispatch.employee.dto;

import java.util.List;

/** ログインユーザーの MyPage 表示用 */
public record MyPageDto(
        String username,
        String displayName,
        List<String> roles,
        boolean employeeLinked,
        Long employeeId,
        String employeeCode,
        String name,
        String nameKana,
        String departmentName,
        String affiliationCompany,
        String position,
        String employeeType,
        String workStatus,
        String photoUrl,
        String email,
        String phone,
        String nearestStation,
        /**
         * 有給対象か。連携なしは null。
         * true=正社員・契約社員、false=個人事業主等（表示は「対象外」）
         */
        Boolean paidLeaveEligible,
        /** 今年度有給残。未初期化・対象外・未連携時は null */
        Integer paidLeaveCurrentYearRemaining,
        /** 前年度有給残（繰越）。未初期化・対象外・未連携時は null */
        Integer paidLeavePreviousYearRemaining,
        /** 合計残（互換・表示用）。未初期化・対象外・未連携時は null */
        Integer paidLeaveRemaining,
        /** 次回失効予定日（ISO yyyy-MM-dd）。算出不能時 null */
        String paidLeaveNextExpireDate,
        /** 失効予定日数（次回失効バケットの残）。算出不能時 null */
        Integer paidLeaveNextExpireDays,
        /** 管理者のみ。一般ユーザーは null（管理者は専用 MyPage） */
        MyPageAdminOverviewDto adminOverview,
        /**
         * 非管理者向け Widget ID 一覧（W01…）。管理者は空リスト。
         * 表示可否の正はサーバ；フロントは本リストに従う。
         */
        List<String> visibleWidgets,
        /** W01：人事・営業のみ実データ。その他ロールは空＝「なし」 */
        List<MyPageNoticeItemDto> notices,
        /** 通知モジュールを本画面で読む権限があるか（人事・営業） */
        boolean noticesReadable,
        /** W06：現行配属。Widget 非表示時は空リスト */
        List<MyPageParticipationDto> participations,
        /**
         * 営業・部長・事業部長の本職／兼職スコープ（会社・部門）。
         * 人事は全社参照のため空でも可。管理者は空。
         */
        List<MyPageManagementScopeDto> managementScopes
) {
}
