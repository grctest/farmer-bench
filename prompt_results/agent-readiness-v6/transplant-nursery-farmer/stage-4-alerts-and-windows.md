# Stage 4 — Alerts and windows

## Scope

`transplantAlerts` publishes readiness and expiry with the next enabling tool, and a missed window fails non-destructively.

## Verdict

**Implemented with a visibility gap (`source-verified`).** Alerts and windows carry the right message, severity, `requires` and `enablingTool`, and an expired/early batch fails without mutating state. The alerts are published only in the dedicated `transplants` observation slice and greenhouse status, not merged into the top-level observation `alerts` feed (F102-09).

## Evidence matrix

| Gate | Evidence |
|---|---|
| Alert builder | `transplantAlerts` (`transplants.ts:556-608`): includes any batch with `now >= readyDay - 3` or `healthPct < 90`. Messages distinguish expired (`call raise_transplants`), low health (`manage greenhouse humidity` / `plant now`), ready (`plant_transplants`), and not-yet-ready. Severity: `high` if expired or health `< 60`, `medium` if `< 90`, else `low`. `requires` and `enablingTool` are populated with the same tool (or `manage_greenhouse action=climate`). |
| Observation surface | `transplantView.alerts` maps alerts, adds `deadlineDay = readyThroughYearIndex * 365 + readyThroughDay` and `freshAsOfDay` (`observe-views.ts:8795-8810`); the view is attached at `observe.ts:6547` as `observation.transplants`. `manage_greenhouse action=status` republishes `transplantAlerts` (`greenhouse.ts:270-280`). **Not** appended to `allAlerts`/`alertFanIn` (`observe-views.ts:7600-7670`), so it does not appear in the top-level alert list. |
| Window gate | `useTransplantBatch` (`transplants.ts:451-465`): before ready → `TRANSPLANT_NOT_READY` with enabling tool `manage_greenhouse action=climate`; after `readyThroughDay` → `TRANSPLANT_EXPIRED` with enabling tool `raise_transplants`. Both return the original state. |
| Non-destructive failure | The `plant_transplants` handler creates the work order first, but if `useTransplantBatch` rejects, it returns the pre-handler `state` (`crop-animal-expansion.ts:1033-1039`), discarding the newly created order and its reservations. The batch remains in `extendedSystems.transplants.batches` (no cash deduction; no bonus). |
| Window mechanics | `raiseTransplants` computes `readyAbsolute = now + daysToReady`, `throughAbsolute = readyAbsolute + windowDays` and persists both as `(yearIndex, day)` pairs (`transplants.ts:292-298`); `useTransplantBatch` compares absolute days, so a year-boundary window works. |
| Expired-batch lifecycle | Expired batches stay in state and are pruned only when a new batch is raised (`transplants.ts:264-267`, `:337`). No write-off posting, no refund. |
| Scheduler / Night | `advanceTransplantNight` runs nightly (`labor-system.ts:577`) and drives health-based alerts; no window auto-expiry mutation. |
| Ledger / NAV | Expired batch is a sunk `seed` expense already posted at raise; no further posting. |

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass (alerts object in transplant slice; greenhouse status) |
| Reachable | Pass — the slice is present whenever `extendedSystems.transplants` exists |
| Executed | Pass (builder called by observe-views and greenhouse) |
| Effective | Pass (codes and enabling tools inform the agent; window enforced at use time) |
| Observable and recoverable | Partial: visible in `get_observation.transplants` and `manage_greenhouse status`, not in top-level `observation.alerts` (F102-09); enabling tools are correct |
| Settled and durable | Pass (no state mutation on failure; no ledger double-post) |
| Repeatable | Pass (window logic is year-relative and reusable) |

## Findings touching this stage

- F102-09 (Low): transplant alerts are slice-only, not in top-level `allAlerts`.
- F102-05 (Medium): queued orders bypass the window/consumption gate entirely after activation (handled in stage 2).


## Post-remediation status (2026-12-31)

The findings touching this stage (F102-02 through F102-11) are implemented and verified; see `findings-and-fixes.md` → "Implementation status" for changed symbols and test evidence. The stage verdict above is preserved as the original pre-remediation snapshot.
