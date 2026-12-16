# Stage 4 - Daily life loop

Goal: owner fatigue, sustainable hours, rest days and slip risk are operational constraints; dispatcher recovery for paused owner orders (critical wake, horizon clamp, rest days) works.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_owner_status`, `rest_until_fit`, sleep/`wake_in_days`, `reflect` | committed-artifact |
| Reachable | pass | rest and sleep are dispatcher-owned, always available to the owner | committed-artifact |
| Executed | pass | `advanceOwnerWellbeing` advances fatigue/sleep debt/stress; sleep advances phase by phase |
| Effective | **partial** | enforcement is asymmetric: work-order **activation** rejects above the 12 h `maxHoursPerDay` cap (`src/farmbench/tools/registry-work-order-activation.ts:300-313`), the Night dispatch allows the 18 h overtime band (`ownerHoursCap x overtimeMultiplier`, `src/farmbench/engine/scheduler/index.ts:1990-1998`), and direct owner-hour spends (care, chores, non-work-order actions) are not bounded by either gate | source-backed (activation and Night lines read; direct spends not re-probed) |
| Observable / recoverable | pass | `OWNER_HOURS_EXCEEDED` carries `projectedHours`, `maxHoursPerDay`, `overtimeMultiplier`, `enablingTool: end_day` | source-verified |
| Settled / durable | pass | `WORK_IN_DAY` hours clamp to a 24 h physical day; fatigue recovers at Night | committed-artifact |

## Trace

- Tools: `get_owner_status`, `rest_until_fit`, `end_phase`, `end_day` with `wake_in_days`, `reflect`.
- Owner symbols: `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `#ownerStatusPayload`; `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` (12 h cap, 1.5x overtime); `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (wake 1-30), `#MAX_END_DAY_TRANSITIONS` (5).
- Persisted state: `extendedSystems.wellbeing`.
- Invariants: max 24 worked hours/day.
- Ledger/NAV: none.

## Findings

- **SOLO-03 (Low/Medium)** owner-hour enforcement is split across three gates. See `findings-and-fixes.md`.
