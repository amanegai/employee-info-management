package jp.dispatch.employee.service;

import jakarta.servlet.http.HttpServletRequest;
import jp.dispatch.employee.auth.AppUserDetails;
import jp.dispatch.employee.auth.SecurityService;
import jp.dispatch.employee.dto.AuditLogDto;
import jp.dispatch.employee.dto.PagedResultDto;
import jp.dispatch.employee.repository.AuditLogRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class AuditLogService {

    private static final DateTimeFormatter TIMESTAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");
    private static final ZoneId ZONE = ZoneId.of("Asia/Tokyo");

    private final AuditLogRepository repository;
    private final SecurityService securityService;

    public AuditLogService(AuditLogRepository repository, SecurityService securityService) {
        this.repository = repository;
        this.securityService = securityService;
    }

    public void log(String action, String entityType, String entityId, String detail) {
        AppUserDetails user = securityService.currentUser();
        logAs(
                user != null ? user.getId() : null,
                user != null ? user.getUsername() : "system",
                action,
                entityType,
                entityId,
                detail
        );
    }

    public void logAs(Long userId, String username, String action, String entityType, String entityId, String detail) {
        repository.insert(
                userId,
                username != null ? username : "system",
                action,
                entityType,
                entityId,
                detail,
                resolveClientIp(),
                LocalDateTime.now(ZONE).format(TIMESTAMP)
        );
    }

    public List<AuditLogDto> listRecent(int limit, String action) {
        requireViewPermission();
        return repository.findRecent(limit, action);
    }

    public PagedResultDto<AuditLogDto> search(
            String keyword,
            String action,
            String dateFrom,
            String dateTo,
            int page,
            int size
    ) {
        requireViewPermission();
        validateDate(dateFrom, "開始日");
        validateDate(dateTo, "終了日");
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(size, 1), 200);
        long total = repository.count(keyword, action, dateFrom, dateTo);
        int offset = (safePage - 1) * safeSize;
        List<AuditLogDto> items = total == 0
                ? List.of()
                : repository.search(keyword, action, dateFrom, dateTo, safeSize, offset);
        return new PagedResultDto<>(items, total, safePage, safeSize);
    }

    private void requireViewPermission() {
        if (!securityService.canManageUsers()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "監査ログの閲覧権限がありません");
        }
    }

    private static void validateDate(String value, String label) {
        if (value == null || value.isBlank()) {
            return;
        }
        try {
            LocalDate.parse(value.trim());
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + "の形式が不正です");
        }
    }

    private static String resolveClientIp() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpServletRequest request = attributes.getRequest();
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
            return request.getRemoteAddr();
        }
        return null;
    }
}
