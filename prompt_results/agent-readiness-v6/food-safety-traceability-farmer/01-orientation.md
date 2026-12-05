# Stage 1 - Orientation

## Scope

Read-only orientation for a saleability guardian: `get_food_safety_status`,
`get_herd_status`, and `get_observation` must disclose withdrawal countdowns, lot
lineage, holds and the enabling tools without previewing a seeded buyer-test outcome.

## Trace

`get_food_safety_status` is a single `observe` entry, phase `*`, `readOnly: true`
(`src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`). It reads
`state.livestock` treatments through `checkLivestockSaleAllowed`, scans inventory for
residue-tested products, and reports `traceable`, `traceabilityLotId`,
`holdActive`/`holdUntilTick`, `saleBlock` from `finishedGoodSaleBlock`, and apiary
withdrawal from `apiarySaleBlocked`. Its `basis` string explicitly says
"present withdrawal, lineage and hold state; no outcome preview"
(`w3-read-tools.ts:480-481`), so the seeded residue draw is not leaked.
`get_herd_status` is dispatched from `foundationToolEntries` to the local
`herdStatus` (`registry/foundation.ts:253`, `:1048`). Observation alerts are built by
`buildObservation` (`engine/observe.ts:2965`) and its view helpers.

One display defect: both `get_food_safety_status` (`w3-read-tools.ts:463-471`) and
`herdStatus`'s withdrawal source call `matchingWithdrawalActive` without
`sourceHerdIds`. For a raw product this triggers the species-wide fallback in
`engine/food-safety.ts:93-99`, so an unrelated herd of the same species with an active
withdrawal is reported against a lot that did not come from it.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `get_food_safety_status` (generated closed schema) | One `observe` entry, phase `*`, readOnly, provider-visible via `providerVisibleTools` | `foodSafetyStatusTool.invoke` | none | none (read-only) | reads `livestock[].treatments`, `inventory[].lotHoldUntilTick`, apiary | itself; no seeded outcome preview | none | `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool` | source-verified | Exposed pass; Reachable pass; Observable partial |
| `get_herd_status` | `foundationToolEntries`, phase `*`, readOnly | `herdStatus` | none | none | herd treatments, individuals | withdrawal ticks and treatment ids | none | `src/farmbench/tools/registry/foundation.ts#herdStatus` | source-verified | Exposed pass; Observable partial |
| `get_observation` | `observeToolEntries`, phase `*` | `buildObservation` | none | none | full state projection | alerts, deadlines, enabling tools | none | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Exposed pass; Reachable pass |

## Gate assessment

- **Exposed:** pass - exactly one registry entry per tool, provider-visible, correct
  phase (`*`).
- **Reachable:** pass - no prerequisite hides the read tools.
- **Executed:** n/a (reads).
- **Effective:** partial - withdrawal is reported species-wide when a lot has no
  lineage, so the agent can see a blocker that does not apply to its lot (friction,
  not a hidden blocker).
- **Observable and recoverable:** partial - counts and enabling state are exposed;
  the species-wide over-report is misleading.
- **Settled and durable:** n/a.
- **Repeatable and economical:** n/a for orientation.
