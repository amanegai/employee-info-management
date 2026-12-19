package jp.dispatch.employee.dto;

import java.util.List;

/** W11 部門管理状況 */
public record MyPageDeptStatusDto(
        List<MyPageDeptStatusScopeDto> scopes
) {
}
