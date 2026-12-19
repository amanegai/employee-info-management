import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { formatEmployeeLabel } from '../utils/clientRecordForm';

function employeeLabel(employee) {
  if (!employee) return '';
  return employee.name || employee.employeeCode || `社員#${employee.id}`;
}

function employeeMeta(employee) {
  if (!employee) return '';
  return [employee.employeeCode, employee.departmentName, employee.position].filter(Boolean).join(' · ');
}

function matchesQuery(employee, query) {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return true;
  const haystack = [employee.name, employee.employeeCode, employee.departmentName, employee.position]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(keyword);
}

/**
 * 社員の検索付き選択（タスク担当など）。
 * @param {object} props
 * @param {Array<{ id: number|string, name?: string, employeeCode?: string, departmentName?: string, position?: string }>} props.options
 * @param {string} props.value employeeId or ''
 * @param {string} [props.fallbackLabel]
 * @param {(nextId: string) => void} props.onChange
 * @param {boolean} [props.allowEmpty]
 * @param {string} [props.emptyLabel]
 * @param {string} [props.placeholder]
 * @param {string} [props.hint]
 */
export default function EmployeeSearchPicker({
  id,
  options = [],
  value = '',
  fallbackLabel = '',
  onChange,
  disabled = false,
  required = false,
  allowEmpty = true,
  emptyLabel = '未設定',
  placeholder = '氏名・社員番号で検索して選択',
  hint = '営業・部長・事業部長の社員から選択',
  size = 'md',
}) {
  const listId = useId();
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(() => {
    if (!value) return null;
    return options.find((item) => String(item.id) === String(value)) || null;
  }, [options, value]);

  const selectedLabel = selected
    ? formatEmployeeLabel(selected)
    : value
      ? fallbackLabel || `社員#${value}`
      : '';

  const filtered = useMemo(() => {
    const list = options.filter((item) => matchesQuery(item, query));
    if (
      value &&
      !options.some((item) => String(item.id) === String(value)) &&
      matchesQuery({ name: fallbackLabel || String(value) }, query)
    ) {
      return [{ id: value, name: fallbackLabel || `社員#${value}` }, ...list];
    }
    return list;
  }, [options, query, value, fallbackLabel]);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        setQuery('');
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function openPicker() {
    if (disabled) return;
    setOpen(true);
    setQuery('');
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function selectEmployee(nextId) {
    onChange(String(nextId));
    setOpen(false);
    setQuery('');
  }

  function clearSelection(event) {
    event.stopPropagation();
    if (disabled) return;
    onChange('');
    setOpen(true);
    setQuery('');
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const sizeClass = size === 'sm' ? ' employee-search-picker--sm' : '';

  return (
    <div
      ref={rootRef}
      className={`employee-search-picker project-registrant-picker${sizeClass}${open ? ' is-open' : ''}${disabled ? ' is-disabled' : ''}`}
    >
      <button
        type="button"
        id={id}
        className={`project-registrant-picker-trigger${selectedLabel ? '' : ' is-placeholder'}`}
        onClick={openPicker}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-required={required || undefined}
      >
        <span className="project-registrant-picker-trigger-main">
          <i className="bi bi-person-check" aria-hidden="true" />
          <span className="project-registrant-picker-trigger-text">
            {selectedLabel || placeholder}
          </span>
        </span>
        <span className="project-registrant-picker-trigger-actions">
          {selectedLabel && !disabled ? (
            <span
              role="button"
              tabIndex={-1}
              className="project-registrant-picker-clear"
              onClick={clearSelection}
              aria-label="選択をクリア"
            >
              <i className="bi bi-x-lg" aria-hidden="true" />
            </span>
          ) : null}
          <i className={`bi ${open ? 'bi-chevron-up' : 'bi-chevron-down'}`} aria-hidden="true" />
        </span>
      </button>

      {required ? <input type="hidden" value={value} required readOnly tabIndex={-1} /> : null}

      {open ? (
        <div className="project-registrant-picker-panel" role="presentation">
          <div className="project-registrant-picker-search">
            <i className="bi bi-search" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              className="form-control form-control-sm"
              placeholder="氏名・社員番号・部署で検索"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="社員を検索"
              autoComplete="off"
            />
          </div>
          <ul id={listId} className="project-registrant-picker-list" role="listbox" aria-label="社員候補">
            {allowEmpty ? (
              <li role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={!value}
                  className={`project-registrant-picker-option${!value ? ' is-selected' : ''}`}
                  onClick={() => selectEmployee('')}
                >
                  <span className="project-registrant-picker-option-avatar" aria-hidden="true">
                    <i className="bi bi-dash-lg" />
                  </span>
                  <span className="project-registrant-picker-option-body">
                    <strong>{emptyLabel}</strong>
                  </span>
                  {!value ? (
                    <i className="bi bi-check-lg project-registrant-picker-option-check" aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            ) : null}
            {filtered.length === 0 ? (
              <li className="project-registrant-picker-empty" role="presentation">
                一致する社員がいません
              </li>
            ) : (
              filtered.map((item) => {
                const itemId = String(item.id);
                const selectedItem = itemId === String(value);
                return (
                  <li key={itemId} role="presentation">
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedItem}
                      className={`project-registrant-picker-option${selectedItem ? ' is-selected' : ''}`}
                      onClick={() => selectEmployee(itemId)}
                    >
                      <span className="project-registrant-picker-option-avatar" aria-hidden="true">
                        {employeeLabel(item).charAt(0)}
                      </span>
                      <span className="project-registrant-picker-option-body">
                        <strong>{employeeLabel(item)}</strong>
                        {employeeMeta(item) ? (
                          <span className="project-registrant-picker-option-meta">{employeeMeta(item)}</span>
                        ) : null}
                      </span>
                      {selectedItem ? (
                        <i className="bi bi-check-lg project-registrant-picker-option-check" aria-hidden="true" />
                      ) : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
          <p className="project-registrant-picker-hint mb-0">
            {hint}（{options.length}名）
          </p>
        </div>
      ) : null}
    </div>
  );
}
