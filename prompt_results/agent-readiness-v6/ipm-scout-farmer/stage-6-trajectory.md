# Stage 6 - Trajectory

Live completed-order resistance versus the multi-season projection.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | Resistance is read from field status/scouting; `projectResistanceTrajectory` is exported. |
| Reachable | pass | Resistance derives from completed spray orders. |
| Executed | pass | `fieldMoaResistance` rebuilds per mode from completed orders in completion order (`src/farmbench/engine/agronomy.ts:617-726`). |
| Effective | pass | Same-mode streaks compound, year boundaries reset, mechanical passes relieve. |
| Observable/recoverable | pass | Peak resistance is published; under-dose and tank-mix advisories are attached (`agronomy.ts:601-604`). |
| Settled/durable | pass | Derived from persisted orders each read, so it survives ticks. |
| Repeatable/economical | partial | The projection has no live caller into state; it is advisory only. |

## Trace

- Public tool/action and schema: resistance fields on `get_field_status`; no dedicated projection tool.
- Registration/availability: read projection only.
- Handler: `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:617`); `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` (`:1805`).
- Engine mutation: none; recomputed from orders.
- Scheduler/Night caller: quality pass reads it (`agronomy.ts:1653`).
- Persisted state/invariants: order `effectData` dose/tank-mix/mode.
- Observation/alert: `priorYearResistanceAdvisory` (`agronomy.ts` around `:580-605`) reports missing historical metadata.
- Ledger/NAV: indirect through efficacy.
- Source symbol: `src/farmbench/engine/pests.ts#projectResistanceTrajectory` (`:1192`).
- Evidence class: source-verified.

## Notes

`projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:1192`) repeats
`resistanceFactorAfterSpray` per hypothetical season but is not called by any
state writer in `src/farmbench` - it is a pure what-if calculator. The live
authority is `fieldMoaResistance`. The projection and the live path also differ:
the live path adds a per-pass accrual through `resistanceStampAfterPass`-style
semantics only where wired, so projected and actual resistance can diverge.
