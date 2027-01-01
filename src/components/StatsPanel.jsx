export default function StatsPanel({ stats }) {
  const { total, active, completed, overdue, progress } = stats;

  return (
    <section className="stats panel" aria-label="Статистика задач">
      <div className="stats__header">
        <div>
          <p className="eyebrow">Прогресс</p>
          <h2>Ваш день в задачах</h2>
        </div>
        <span className="stats__percent" aria-label={`Выполнено ${progress}%`}>
          {progress}%
        </span>
      </div>

      <div
        className="progress"
        role="progressbar"
        aria-label="Выполнено задач"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <span style={{ width: `${progress}%` }} />
      </div>

      <dl className="stats__grid">
        <div className="stat-card" role="group" aria-label={`Всего задач: ${total}`}>
          <dt>Всего</dt>
          <dd>{total}</dd>
        </div>
        <div
          className="stat-card stat-card--active"
          role="group"
          aria-label={`Активных задач: ${active}`}
        >
          <dt>Активные</dt>
          <dd>{active}</dd>
        </div>
        <div
          className="stat-card stat-card--done"
          role="group"
          aria-label={`Завершённых задач: ${completed}`}
        >
          <dt>Завершено</dt>
          <dd>{completed}</dd>
        </div>
        <div
          className={`stat-card ${overdue ? "stat-card--overdue" : ""}`}
          role="group"
          aria-label={`Просроченных задач: ${overdue}`}
        >
          <dt>Просрочено</dt>
          <dd>{overdue}</dd>
        </div>
      </dl>
    </section>
  );
}
