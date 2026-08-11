import React, { useMemo } from "react";
import { useApp } from "../context/AppContext";
import "./StreakCard.css";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_LABELS = ["Sun","","Tue","","Thu","","Sat"];

export default function StreakCard() {
  const { streak, activityMap, sessions } = useApp();

  const { weeks, monthLabels } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Go back exactly 52 weeks from today, align to Sunday
    const start = new Date(today);
    start.setDate(start.getDate() - 52 * 7 + 1);
    start.setDate(start.getDate() - start.getDay()); // snap to Sunday

    const weeks = [];
    const monthLabels = []; // { col, label }
    let lastMonth = -1;
    let col = 0;
    let cursor = new Date(start);

    while (cursor <= today) {
      const week = [];
      const weekStartMonth = cursor.getMonth();

      for (let d = 0; d < 7; d++) {
        const y = cursor.getFullYear();
        const m = cursor.getMonth() + 1;
        const day = cursor.getDate();
        const key = `${y}-${m}-${day}`;
        const isFuture = cursor > today;

        week.push({
          key,
          label: cursor.toLocaleDateString("en-US", {
            month: "short", day: "numeric", year: "numeric",
          }),
          count: isFuture ? 0 : (activityMap[key] || 0),
          isFuture,
          isToday: cursor.toDateString() === today.toDateString(),
        });

        cursor.setDate(cursor.getDate() + 1);
      }

      // Add month label at the first week of a new month
      if (weekStartMonth !== lastMonth) {
        monthLabels.push({ col, label: MONTHS[weekStartMonth] });
        lastMonth = weekStartMonth;
      }

      weeks.push(week);
      col++;
    }

    return { weeks, monthLabels };
  }, [activityMap]);

  const totalActiveDays = useMemo(
    () => Object.values(activityMap).filter((v) => v > 0).length,
    [activityMap]
  );

  const getLevel = (count) => {
    if (count === 0) return 0;
    if (count === 1) return 1;
    if (count === 2) return 2;
    if (count <= 4)  return 3;
    return 4;
  };

  return (
    <div className="streak-card">

      {/* Header */}
      <div className="streak-card-header">
        <h3 className="streak-card-title">Activity</h3>
        <span className="streak-card-sub">
          {sessions.length} session{sessions.length !== 1 ? "s" : ""} in the last year
        </span>
      </div>

      {/* Streak numbers */}
      <div className="streak-stats-row">
        <div className="streak-stat">
          <span className="streak-stat-icon">🔥</span>
          <span className="streak-stat-value">{streak?.current ?? 0}</span>
          <span className="streak-stat-label">Current Streak</span>
        </div>
        <div className="streak-stat-divider" />
        <div className="streak-stat">
          <span className="streak-stat-icon">⚡</span>
          <span className="streak-stat-value">{streak?.longest ?? 0}</span>
          <span className="streak-stat-label">Longest Streak</span>
        </div>
        <div className="streak-stat-divider" />
        <div className="streak-stat">
          <span className="streak-stat-icon">📅</span>
          <span className="streak-stat-value">{totalActiveDays}</span>
          <span className="streak-stat-label">Active Days</span>
        </div>
      </div>

      {/* Heatmap */}
      <div className="heatmap-wrap">

        {/* Month row */}
        <div className="heatmap-top-row">
          <div className="day-labels-spacer" />
          <div className="month-row">
            {monthLabels.map((ml, i) => (
              <span
                key={i}
                className="month-label"
                style={{ gridColumnStart: ml.col + 1 }}
              >
                {ml.label}
              </span>
            ))}
          </div>
        </div>

        {/* Day labels + grid */}
        <div className="heatmap-body">
          <div className="day-labels">
            {DAY_LABELS.map((d, i) => (
              <span key={i} className="day-label">{d}</span>
            ))}
          </div>

          <div className="heatmap-grid">
            {weeks.map((week, wi) => (
              <div key={wi} className="heatmap-week">
                {week.map((cell) => (
                  <div
                    key={cell.key}
                    className={`heatmap-cell level-${
                      cell.isFuture ? "future" : getLevel(cell.count)
                    }${cell.isToday ? " today" : ""}`}
                    title={cell.isFuture ? "" : `${cell.label} — ${cell.count} session${cell.count !== 1 ? "s" : ""}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="heatmap-legend">
          <span className="legend-label">Less</span>
          {[0,1,2,3,4].map((l) => (
            <div key={l} className={`heatmap-cell level-${l}`} />
          ))}
          <span className="legend-label">More</span>
        </div>

      </div>
    </div>
  );
}