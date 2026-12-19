package jp.dispatch.employee.repository;

import jp.dispatch.employee.config.DatabaseDialect;
import jp.dispatch.employee.dto.AuditLogDto;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;

@Repository
public class AuditLogRepository {

    private final JdbcTemplate jdbc;
    private final DatabaseDialect dialect;

    public AuditLogRepository(JdbcTemplate jdbc, DatabaseDialect dialect) {
        this.jdbc = jdbc;
        this.dialect = dialect;
    }

    public void insert(
            Long userId,
            String username,
            String action,
            String entityType,
            String entityId,
            String detail,
            String ipAddress,
            String occurredAt
    ) {
        jdbc.update(
                """
                INSERT INTO audit_log (occurred_at, user_id, username, action, entity_type, entity_id, detail, ip_address)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                occurredAt,
                userId,
                username,
                action,
                entityType,
                entityId,
                detail,
                ipAddress
        );
    }

    public long count(
            String keyword,
            String action,
            String dateFrom,
            String dateTo
    ) {
        var sql = new StringBuilder("SELECT COUNT(*) FROM audit_log WHERE 1=1");
        var params = new ArrayList<Object>();
        appendFilters(sql, params, keyword, action, dateFrom, dateTo);
        Long count = jdbc.queryForObject(sql.toString(), Long.class, params.toArray());
        return count != null ? count : 0L;
    }

    public List<AuditLogDto> search(
            String keyword,
            String action,
            String dateFrom,
            String dateTo,
            int limit,
            int offset
    ) {
        var sql = new StringBuilder(
                """
                SELECT id, occurred_at, user_id, username, action, entity_type, entity_id, detail, ip_address
                FROM audit_log
                WHERE 1=1
                """
        );
        var params = new ArrayList<Object>();
        appendFilters(sql, params, keyword, action, dateFrom, dateTo);
        sql.append(" ORDER BY id DESC LIMIT ? OFFSET ?");
        params.add(limit);
        params.add(offset);
        return jdbc.query(
                sql.toString(),
                (rs, rowNum) -> new AuditLogDto(
                        rs.getLong("id"),
                        rs.getString("occurred_at"),
                        rs.getObject("user_id") != null ? rs.getLong("user_id") : null,
                        rs.getString("username"),
                        rs.getString("action"),
                        rs.getString("entity_type"),
                        rs.getString("entity_id"),
                        rs.getString("detail"),
                        rs.getString("ip_address")
                ),
                params.toArray()
        );
    }

    /** @deprecated 互換用。新規は {@link #search} を使う */
    public List<AuditLogDto> findRecent(int limit, String action) {
        return search(null, action, null, null, Math.min(Math.max(limit, 1), 500), 0);
    }

    private void appendFilters(
            StringBuilder sql,
            List<Object> params,
            String keyword,
            String action,
            String dateFrom,
            String dateTo
    ) {
        if (keyword != null && !keyword.isBlank()) {
            String pattern = "%" + keyword.trim() + "%";
            sql.append(" AND (")
                    .append(dialect.likeIgnoreCase("username")).append(" OR ")
                    .append(dialect.likeIgnoreCase("COALESCE(detail, '')")).append(" OR ")
                    .append(dialect.likeIgnoreCase("COALESCE(entity_type, '')")).append(" OR ")
                    .append(dialect.likeIgnoreCase("COALESCE(entity_id, '')")).append(" OR ")
                    .append(dialect.likeIgnoreCase("COALESCE(ip_address, '')")).append(" OR ")
                    .append(dialect.likeIgnoreCase("COALESCE(action, '')"))
                    .append(")");
            for (int i = 0; i < 6; i++) {
                params.add(pattern);
            }
        }
        if (action != null && !action.isBlank()) {
            sql.append(" AND action = ?");
            params.add(action.trim());
        }
        if (dateFrom != null && !dateFrom.isBlank()) {
            sql.append(" AND occurred_at >= ?");
            params.add(dateFrom.trim() + "T00:00:00");
        }
        if (dateTo != null && !dateTo.isBlank()) {
            sql.append(" AND occurred_at <= ?");
            params.add(dateTo.trim() + "T23:59:59");
        }
    }
}
