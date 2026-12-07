# Stage 3 — Work windows (`assessWorkWindow`)

Fit conditions must gate the available work window.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Assessment | Spray/harvest/outdoor with reasons and canonical codes | `src/farmbench/engine/work-windows.ts:189-297` |
| Default trafficable | `trafficable = true` when omitted | `:191,307,343` |
| Codes | `TRAFFICABILITY`, `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`, `OK` | `:221-257` |
| Work-window seam | Optional, canonically omitted; neutral reads when absent | `lat.md/weather.md:61-65`; `src/farmbench/engine/work-windows.ts:127-141` |
| Read tool default | `field?.trafficable ?? true` when no fieldId is supplied | `src/farmbench/tools/registry/work-windows.ts:48` |
| Operation mapping | `spray` -> spray, `harvest` -> harvest, all else -> outdoor | `src/farmbench/engine/work-windows.ts:331-338` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `manage_work_windows` (`enable`/`read`), `read` accepts `fieldId`.
- **Registration/availability:** `src/farmbench/tools/registry/work-windows.ts`; registered standard tool.
- **Handler:** computes assessments; no mutation on read.
- **Engine mutation:** `advanceWorkWindowNight` caches the upcoming day's smoke/lightning flags.
- **Scheduler/Night caller:** the labor system's Night pass caches; dispatch and order creation assess.
- **Persisted state/invariants:** `extendedSystems.workWindow.today`.
- **Observation/alert:** `workWindowAlerts` feeds `buildObservation`.
- **Ledger/NAV:** none.
- **Source symbol file:line:** `src/farmbench/engine/work-windows.ts:189-297`.
- **Evidence class:** source-verified.

## Verdict

**Partially functional.** Trafficability does close the window, and harvest/spray/outdoor are assessed
separately. But the API's default is "trafficable" and the read tool falls back to it when `fieldId` is omitted,
so an agent that does not name a field is told the window is open even on an unfit field (F1).
