# Stage 1 - Orientation

**Agent goal:** see smoke days, work-window flags and any forage restriction at the hives.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `get_apiary_quality`, `manage_work_windows` (read), observation alerts |
| Registration / availability | quality `src/farmbench/tools/registry/foundation.ts:160`; work windows `src/farmbench/tools/registry/work-windows.ts:workWindowToolEntries` |
| Handler | `apiaryQuality` (`foundation.ts:728`); `assessWorkWindow` (`src/farmbench/engine/work-windows.ts:189`) |
| Engine mutation | none |
| Scheduler / Night caller | `advanceWorkWindowNight` caches the day |
| Persisted state / invariants | `extendedSystems.workWindow.today` |
| Observation / alert | quality: `smokeTaintPct`, `forageIndex`, `sitingHazardFactor`; alerts `apiary:smoke` (`src/farmbench/engine/bees.ts:898`) and `workwindow:smoke` (`work-windows.ts:390`) |
| Ledger / NAV | none |
| Source symbol | `src/farmbench/tools/registry/foundation.ts:836` (`smokeTaintPct`), `:781` (forage) |
| Evidence class | source-verified |

## Trace

The quality tool publishes `smokeTaintPct` (`foundation.ts:836`) but its `forageIndex` does not
pass `smokeIndex` (`foundation.ts:781`), whereas the observation projection does
(`src/farmbench/engine/observe-views.ts:2809`). So two orientation readouts disagree about whether
smoke is reducing forage (F40-2). The work-window alert reports a restricting smoke index with
`manage_work_windows` as the enabling tool (`src/farmbench/engine/work-windows.ts:390`).

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: read-only.
- Effective: yes.
- Observable/recoverable: smoke taint and work-window alert visible; forage inconsistency noted.
- Settled/durable: n/a.
- Repeatable/economical: free.

**Verdict: partially functional** (forage readout inconsistency).
