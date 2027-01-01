# Stage 1 — Batch identity

## Scope

`TRANSPLANT_CROPS` and `raiseTransplants` create bounded batches with unique ids and cell or batch caps; a forged id cannot mint capacity.

## Verdict

**Fully functional as a creation/storage stage (`source-verified`), with local schema drift only.** Raising a batch is exposed, reachable, executing, effective, observable, settled and repeatable. The downstream planting hand-off is where the critical failure sits (`stage-2`).

## Evidence matrix

| Gate | Evidence |
|---|---|
| Public tool / schema | `raise_transplants`, order 153, domain `field_work`, phase `M/A/E`, `additionalProperties: false`; accepts `fieldId`/`field_id`, `cropId`/`crop_id`/`crop`, `cells` integer 1..20,000 (`src/farmbench/tools/registry/crop-animal-expansion.ts:874-935`). No `required` list (see F102-10). |
| Registration / availability | `cropAnimalExpansionToolEntries` is spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`); no `placeholder`, no `available` predicate, no `prerequisite`. `providerVisibleTools` admits it; `availableToolsForState` filters only by `M/A/E` phase. `exportToolSchemas` includes it. |
| Handler | `raise_transplants` handler rejects non-`TRANSPLANT_CROPS` with `UNKNOWN_CROP`, then calls `raiseTransplants` (`crop-animal-expansion.ts:907-916`). |
| Engine mutation | `raiseTransplants` (`src/farmbench/engine/transplants.ts:224-341`): requires `field.protectedStructure.kind` in `{nursery, greenhouse}` (else `TRANSPLANT_REQUIRES_NURSERY`, enabling `build_protected_structure`); validates safe-integer `cells` 1..20,000; rejects over-cap batches; posts ledger `seed` debit / `cash` credit; appends `TransplantBatchState` to `extendedSystems.transplants.batches`. |
| Unique id | `nextSequenceAfter('TRANS-<yearIndex>', allExisting, transplants.sequence)` (`src/farmbench/core/ids.ts:363-378`) → id `TRANS-<year>-<seq>`; the monotonic `sequence` survives expired-batch pruning (`transplants.ts:299-303`), so an id is never reused within a year. |
| Caps | `MAX_TRANSPLANT_BATCHES = 12` (`transplants.ts:173`); `MAX_TRANSPLANT_CELLS = 20_000` (`:174`). `existing` prunes expired batches before the cap count; reserved snapshots on live/unsettled work orders count toward the cap (`:269-287`). |
| Persisted state / invariants | `ExtendedSystemsState.transplants` is additive optional (`:181-185`). `assertTransplant...` block in `src/farmbench/engine/state/invariants-extra.ts:190-214` enforces batch count, non-negative sequence, `cells >= 1`, non-empty crop id, day 1..365, year >= 0, `healthPct` 0..100. `transplantBonusPct` is bounded 0..0.05 by `invariants-foundation.ts:96-97`. |
| Forged id / capacity mint | `useTransplantBatch` resolves the batch from persisted `extendedSystems.transplants.batches` by id and reads `batch.cells` from state (`transplants.ts:448-473`); no tool accepts a caller cell count on the hand-off. A forged `batchId` yields `UNKNOWN_ID`. Protected-structure and cash checks precede the batch append. |
| Observation | `buildObservation` attaches the `transplants` slice (`observe-views.ts:8693-8810`, attached at `observe.ts:6547`); `manage_greenhouse action=status` publishes `transplantBatches` and `transplantAlerts` (`greenhouse.ts:262-280`). |
| Ledger / NAV settlement | Plug cost posts once at raise: `seed` debit / `cash` credit (`transplants.ts:315-334`); `finance.cashCents` is recomputed from the ledger balance. Batches are not an inventory/NAV asset (`scoring.ts` has no transplant reference), so an unused batch is an expensed sunk cost. |
| Repeatability / economy | Unique id prefix is year-indexed, so a second season produces `TRANS-<next-year>-1`; per-batch cash cost is `cells * costPerCellCents` (8–15 cents/cell, `TRANSPLANT_CROPS`). No second-cycle reuse of the same batch exists. |

## Full trace

`raise_transplants` → `cropAnimalExpansionToolEntries` handler → `raiseTransplants` → ledger post (`seed`/`cash`) → `extendedSystems.transplants.batches` + `sequence` → `assertStateInvariants` via `invokeTool` → `get_observation.transplants` / `manage_greenhouse status` → next season id prefix.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass (one entry, correct phase/domain, schema admits all handler keys) |
| Reachable | Pass (tool visible in M/A/E; nursery/greenhouse build tool named by rejection) |
| Executed | Pass (handler mutates state; ledger posts once) |
| Effective | Pass (batch exists with readiness window and health; cost is charged) |
| Observable and recoverable | Pass (batch list, alerts, specific rejection codes `UNKNOWN_CROP`, `TRANSPLANT_REQUIRES_NURSERY`, `INVALID_QUANTITY`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`) |
| Settled and durable | Pass (cash post is durable; no NAV double count) |
| Repeatable and economical | Partially (repeatable; see `stage-5` economics and `stage-2` capacity) |

## Findings touching this stage

- F102-10 (Low): schema omits a `required` list / required `fieldId`/`cropId`/`cells`; rejected only at handler time.
- F102-03/F102-06: the `MAX_TRANSPLANT_CELLS` cap interacts fatally with the zoned population floor and leaves the per-acre plug cost non-viable for most crops.


## Post-remediation status (2026-12-31)

The findings touching this stage (F102-02 through F102-11) are implemented and verified; see `findings-and-fixes.md` → "Implementation status" for changed symbols and test evidence. The stage verdict above is preserved as the original pre-remediation snapshot.
