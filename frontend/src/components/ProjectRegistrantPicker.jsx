import { useEffect, useId, useMemo, useRef, useState } from 'react';

function registrantLabel(registrant) {
  if (!registrant) return '';
  return registrant.displayName || registrant.username || `ユーザー#${registrant.id}`;
}

function matchesQuery(registrant, query) {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return true;
  const haystack = [registrant.displayName, registrant.username]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(keyword);
}

/**
 * 案件登録者の検索付き選択（営業・部長・事業部長）。
 * @param {object} props
 * @param {Array<{ id: number|string, displayName?: string, username?: string }>} props.options
 * @param {string} props.value userId or ''
 * @param {string} [props.fallbackLabel] 候補外の既存登録者表示名
 * @param {(nextId: string) => void} props.onChange
 */
export default function ProjectRegistrantPicker({
  id,
  options = [],
  value = '',
  fallbackLabel = '',
  onChange,
  disabled = false,
  required = false,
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
    ? registrantLabel(selected)
    : value
      ? fallbackLabel || `ユーザー#${value}`
      : '';

  const filtered = useMemo(() => {
    const list = options.filter((item) => matchesQuery(item, query));
    if (
      value &&
      !options.some((item) => String(item.id) === String(value)) &&
      matchesQuery({ displayName: fallbackLabel, username: String(value) }, query)
    ) {
      return [
        { id: value, displayName: fallbackLabel || `ユーザー#${value}`, username: '' },
        ...list,
      ];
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

  function selectRegistrant(nextId) {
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

  return (
    <div
      ref={rootRef}
      className={`project-registrant-picker${open ? ' is-open' : ''}${disabled ? ' is-disabled' : ''}`}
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
          <i className="bi bi-person-badge" aria-hidden="true" />
          <span className="project-registrant-picker-trigger-text">
            {selectedLabel || '氏名で検索して選択'}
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

      {/* ネイティブ required 検証用（非表示） */}
      <input type="hidden" value={value} required={required} readOnly tabIndex={-1} />

      {open ? (
        <div className="project-registrant-picker-panel" role="presentation">
          <div className="project-registrant-picker-search">
            <i className="bi bi-search" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              className="form-control form-control-sm"
              placeholder="表示名・ユーザー名で検索"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="案件登録者を検索"
              autoComplete="off"
            />
          </div>
          <ul id={listId} className="project-registrant-picker-list" role="listbox" aria-label="案件登録者候補">
            {filtered.length === 0 ? (
              <li className="project-registrant-picker-empty" role="presentation">
                一致するユーザーがいません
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
                      onClick={() => selectRegistrant(itemId)}
                    >
                      <span className="project-registrant-picker-option-avatar" aria-hidden="true">
                        {registrantLabel(item).charAt(0)}
                      </span>
                      <span className="project-registrant-picker-option-body">
                        <strong>{registrantLabel(item)}</strong>
                        {item.username && item.displayName ? (
                          <span className="project-registrant-picker-option-meta">@{item.username}</span>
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
            営業・部長・事業部長から選択（{options.length}名）
          </p>
        </div>
      ) : null}
    </div>
  );
}
