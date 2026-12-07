# Stage 6: Enabling-tool loss

Check whether a dropped notice may be the one carrying an enabling tool, since notices have no severity field.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| notices carry no severity | Pass (confirmed) | `NoticeObservation` `observe.ts:1448-1460` has no severity | source-verified |
| actionable notices kept ahead of passive | Pass | `observe-views.ts:3508-3540` | source-verified |
| actionable notices can still be dropped | Pass | when `actionableNotices.length > 100`, `keptActionable.slice(-100)` drops the id-tail | source-verified |
| dropped actionable notice prioritized by importance | **No** | only pond codes/tools get priority (`3518-3527`) | source-verified |
| burst observed | Not re-probed | runtime | runtime |

## Stage trace

- Tool/schema: `enablingTool?` (`observe.ts:1459`), `actionableNotices` count (`2017`).
- Handler: `actionableNotices = allNotices.filter(enablingTool)` (`observe-views.ts:3508`).
- Observation/alert: with no severity, a dropped actionable notice is indistinguishable in importance from a kept one except for the pond heuristic.
- Ledger/NAV: n/a.

**Stage verdict: partially functional.** Passive notices are protected against; actionable ones are not prioritized beyond ponds.

