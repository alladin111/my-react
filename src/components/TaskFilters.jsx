import { FILTER_OPTIONS, SORT_OPTIONS } from "../lib/taskUtils";

export default function TaskFilters({
  filter,
  onFilterChange,
  counts,
  query,
  onQueryChange,
  sort,
  onSortChange,
}) {
  return (
    <section className="filters panel" aria-label="Фильтры и поиск">
      <div className="filter-tabs" role="group" aria-label="Фильтр по статусу">
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`filter-tab ${filter === option.value ? "is-active" : ""}`}
            onClick={() => onFilterChange(option.value)}
            aria-pressed={filter === option.value}
          >
            {option.label}
            <span className="filter-count">{counts[option.value]}</span>
          </button>
        ))}
      </div>

      <div className="filters__tools">
        <label className="search-field">
          <span className="visually-hidden">Поиск по задачам</span>
          <input
            type="search"
            placeholder="Поиск по задачам..."
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            aria-label="Поиск по задачам"
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onQueryChange("")}
              aria-label="Очистить поиск"
            >
              ×
            </button>
          )}
        </label>

        <label className="sort-field">
          <span className="visually-hidden">Сортировка задач</span>
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
            aria-label="Сортировка задач"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
