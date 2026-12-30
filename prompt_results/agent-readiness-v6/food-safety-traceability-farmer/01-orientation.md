# Stage 1 — Orientation

## Scope

`get_food_safety_status`, `get_herd_status`, and `get_observation`; verify withdrawal countdowns, lineage, holds, and enabling tools are visible without previewing a seeded buyer-test outcome.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `get_food_safety_status` single registry entry in `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`, spread by `w3ReadToolEntries` into `observabilityToolEntries`; read-only, phase `*`, domain `observe`. |
| Reachable | Pass (source-verified) | No domain prerequisite; `availableToolsForState` admits all phase-`*` read tools whose `placeholder !== true && agentSafe !== false`. |
| Executed | Pass (source-verified) | Handler reads persisted herds/inventory/apiary; mutates nothing. |
| Effective | Partial (source-verified) | Withdrawal countdowns/treatments and traceability flags are real; lot `saleBlock` is wrong for raw lots and always misses processed withdrawal (F-02). |
| Observable | Partial (source-verified) | `get_herd_status` alerts and `buildObservation` expose withdrawal clocks; `get_food_safety_status` exposes no per-row `enablingTool` hint. |
| Settled/durable | N/A (read-only) |  |
| Repeatable | Pass (source-verified) | Pure read; same state yields same payload. |

## Complete trace

1. **Public tool/schema — `get_food_safety_status`** (`src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`): `readOnly: true`, `phase: '*'`, `domain: 'observe'`. No hand-written `inputSchema`; schema is derived by `fallbackArgKeysFor`/`readToolArgKeys` from the description words plus handler-recorded keys (`herdId`/`herd_id`). `herd_id` is kept because the description names "herd". `herdId` unknown → `UNKNOWN_ID`.
2. **Availability** (`src/farmbench/tools/registry.ts#availableToolsForState`, `#providerVisibleTools`): admitted because it is non-placeholder and has no prerequisite. `pHASE '*'` puts it in all five phase lists (`TOOLS_BY_PHASE`).
3. **Handler** (`foodSafetyStatusTool.invoke`): filters `state.livestock` by optional `herdId`; computes `herdWithdrawalActive`, `checkLivestockSaleAllowed`, `traceabilityComplete`, `traceabilityLotId`, `lotHoldActive`, `apiarySaleBlocked`, and `finishedGoodSaleBlock` per residue-tested lot. Returns `basis: 'present withdrawal, lineage and hold state; no outcome preview'`. It does not call `residueTestOutcome`.
4. **Engine mutation:** none (read-only).
5. **Scheduler/Night caller:** none (read-only).
6. **Persisted state and invariants:** reads `herd.treatments[]`, `lot.id/productId/origin/seedLotId/processedFromLotId/lotHoldUntilTick`, `apiary[].honeyWithdrawalUntilTick`, `apiary[].colony.chemicalResidueViolation`. These shapes are validated by `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (hub) and `#assertOperationsLogState`.
7. **Observation/alert:** `get_herd_status` (see below) publishes a `WITHDRAWAL_ACTIVE` alert with ticks remaining; `src/farmbench/engine/observe.ts#buildObservation` publishes per-herd withdrawal clocks (`observe-views.ts#herdWithdrawalClocks`) and lineage (`observe.ts#observationLineage`).
8. **Ledger/NAV:** none (read-only).
9. **Evidence class:** source-verified.

## `get_herd_status`

- **Exposed** (`src/farmbench/tools/registry/foundation.ts#foundationToolEntries`): single entry from `PLACEHOLDER_TOOLS`, phase `*`, with declared schema (`herd_id`, `detail`, `cursor`, `limit`). It is implemented in `invokeE2` (`get_herd_status`) so it is not a hidden placeholder.
- **Reachable:** admitted; `detail` paging capped at 25, invalid `limit` → `BATCH_TOO_LARGE`/`VALIDATION_ERROR`.
- **Executed/Effect:** `herdStatus` returns `withdrawal: { active, ticksRemaining, blockingTreatmentId, treatments[] }` derived by `checkLivestockSaleAllowed`, plus `standstill`, `diseases`, `care`, alerts. A `WITHDRAWAL_ACTIVE` alert names `get_observation` as enabling tool.
- **Observable:** `UNKNOWN_ID` lists available herd ids and `get_herd_status` as enabling tool.
- **Evidence class:** source-verified.

## `get_observation`

- **Exposed:** `observeToolEntries` read-only tool; `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) assembles fields/herds/alerts/deadlines/notices/lineage.
- **Effective:** herd detail includes withdrawal clocks and the sale-gate authority remains the source of truth; `observationLineage` publishes `sourceHerdIds` and persisted `residueTest` for value-added and graded lots.
- **Gap (F-02):** `get_food_safety_status` computes each lot's `saleBlock` with `finishedGoodSaleBlock({ withdrawalActive: matchingWithdrawalActive(state.livestock, lot.productId, ticks) })` without passing `sourceHerdIds`. `finishedGoodSaleBlock` returns `null` immediately for any non-`processed_*` product, so a raw residue-tested lot shows `saleBlock: null` even when the sale gate will reject it; and because `matchingResidueHerds` returns `[]` for `processed_*` with empty `sourceHerdIds`, a finished good never reports `WITHDRAWAL_ACTIVE` there. The readout is honest about `traceable` and herds' clocks but its per-lot `saleBlock` is not the sale gate's answer.
- **Evidence class:** source-verified.

## Stage verdict

**Partially functional.** Orientation tools are exposed and reachable and expose withdrawal/traceability truth, but the per-lot `saleBlock` projection is not parity with the sale gate, and the food-safety status payload carries no enabling-tool hints.

