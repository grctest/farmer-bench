# Stage 3 — Night close

Trace a real `end_phase`; does the kernel write `q_day` for every dirty cropped cell exactly once?

**Verdict: Functional.** On the Night phase the grid tail calls `closeNightChunks` for cropped
fields; each cell of each dirty chunk is closed once and the chunk bit is cleared.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `closeNightChunks` (`grid-tick.ts:885-1008`). |
| Reachable | `applyGridTickToState` when `clock.phase === 'night' && isCroppedField(field)` (`grid-tick.ts:1135-1141`). |
| Executed | Once per Night tick per gridded cropped field. |
| Effective | `entry.field.qDay[cellIndex] = closeDayCell(...)` (`grid-tick.ts:969-973`). |
| Observable | `lastNightClosed`, `qDayByZone`, checksum (stage 1). |
| Settled | `gridQuality.fields[field.id]` written (`grid-tick.ts:1147-1153`). |
| Repeatable | Dirty bits cleared so a re-run cannot double-close (`grid-tick.ts:985`). |

## Stage trace

- **Tool/schema:** `end_phase` (engine tick).
- **Registration/availability:** agronomy system in canonical order.
- **Handler:** `closeNightChunks` → `closeDayCell`.
- **Engine mutation:** `qDay` raster; zeroed accumulators.
- **Scheduler/Night caller:** agronomy tail after scheduler, before livestock.
- **Persisted state/invariants:** snapshot includes `qDay` and running channels (`io.ts`).
- **Observation/alert:** stats + `gridQuality`.
- **Ledger/NAV:** `gridQualityFactorFor`.
- **Source symbols:** `grid-tick.ts#closeNightChunks`, `kernels.ts#closeDayCell`.
- **Evidence class:** source-verified.

Fallow fields clear dirty bits without closing (`grid-tick.ts:1168-1184`).
