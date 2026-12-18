# Stage 7 — Repair and parts

**Verdict: Partially functional**

## Claim under test

`repairStructureToolEntries` exposes a reachable repair action with a matching schema; `repair_structure` restores condition and clears storm damage only at full condition; parts and labour post once; a damaged cellar can reach repair and a second claim in the same tick fails safely.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `repairStructureToolEntries = repairToolEntries.filter(name === 'repair_structure')` gives one stable structure-repair entry, domain `machinery`, action `repair_structure`, phase `M/A/E` (`machinery-repair.ts:742–744`, tool def at line 500). Schema admits `structureId`/`structure_id`/`conditionGain` (`input-schema-fallbacks.json#repair_structure`). | source-verified |
| Reachable | Handler resolves `structureId` from any `state.structures` entry, so root stores are eligible **by id** — but only when `structure.constructReady === true` and a completed `construct` work order with `effectData.kind === 'construct_structure'`, `structure.lastConstructWorkOrderId`, a delivered/non-grounded loader machine, and a catalog `construct` capability are all present (`machinery-repair.ts:512–561`). | source-verified |
| Executed | `boundedGain = min(conditionGain, STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT)`; `gainApplied > 0` required, else `STRUCTURE_AT_FULL_CONDITION`. Charges from `assetFullConditionValueCents(structure)` (full basis, not written-down resale), posts one `repairs` debit / `cash` credit via `applyEffects`, and calls `clearLinkedStorageFailure` at full condition (`machinery-repair.ts:562–645`). | source-verified |
| Effective | `applyStructureConditionWrite` lifts condition and re-stamps `fullResaleValueCents`; `stormDamagePct` is scaled down and set to `0` only when `repairedCondition >= 100`; `constructReady: false` blocks a second claim in the same tick (`machinery-repair.ts:602–618`). | source-verified |
| Observable/recoverable | Rejection returns `PRECONDITION_FAILED` with `enablingTool: start_work_order` and `followUpTool: activate_work_order`, so the hidden prerequisite has an actionable recovery path. Cash gate returns `INSUFFICIENT_CASH` with `borrow_operating_line`. | source-verified |

## Defect

- **RC-REPAIR-PREREQ (Medium):** neither `build_root_storage` (`operations.ts:621–628`) nor `findOrCreateRootStructure` (`storage.ts:529–536`) sets `constructReady`, `lastConstructWorkOrderId` or `lastConstructMachineId`. A storm- or flood-damaged root cellar therefore fails `repair_structure` with `PRECONDITION_FAILED` until the agent first completes a `construct_structure` work order bound to a loader machine. The two-step activation is discoverable only from the rejection, not from the build tool's result or the repair tool description (which lists barn/shed/bin/fence/water/greenhouse but not root stores). This is material agent friction and a hidden state prerequisite.

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `repairStructureToolEntries` | single exposed structure repair | source-verified |
| `repair_structure` handler | condition/storm/ledger settlement | source-verified |
| `applyStructureConstruction` | only setter of `constructReady` | source-verified |
| `applyStructureConditionWrite`, `clearLinkedStorageFailure` | NAV-safe full-condition repair | source-verified |
| `registry-work-orders.ts#construct_structure` | how an agent satisfies the prerequisite | source-verified |

Back to the [pack index](README.md).
