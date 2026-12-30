# 7. Repair and parts

## Verdict: Partially functional

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| `repairStructureToolEntries` exposed with schema | PASS | `machinery-repair.ts:742` exports the single `repair_structure` entry (registry `repairToolEntries` slice); `repair_structure` is provider-visible (M/A/E) with fallback schema admitting `structureId`/`structure_id`, `conditionGain`. |
| A damaged cellar can reach repair | PARTIAL | `repair_structure` (`machinery-repair.ts:502`) requires `structure.constructReady === true`, `lastConstructWorkOrderId` matching a completed `construct` order and `lastConstructMachineId` (`:515-547`). `build_root_storage` never sets these; only `applyStructureConstruction` (`infrastructure-assets.ts:1731`) does, and it refuses a second construct on the same structure in the same year (`constructYearIndex`). So repair needs a loader construct order and is once-per-year. **RC-06** |
| Restores condition with real cost | PASS | `costCents = round(basis * gainApplied / 100)`; debits `repairs`, credits `cash` once via `applyEffects`. |
| Clears storm damage only at full condition | PASS | `stormDamagePct` is scaled by remaining loss, set to 0 at `repairedCondition >= 100` (`machinery-repair.ts:600-615`). |
| Second claim in same tick fails safely | PASS | `gainApplied <= 0` → `STRUCTURE_AT_FULL_CONDITION`; `conditionGain` bounded by `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT`; payment after validation. |
| Repair observable | PASS | Returns `{structureId, condition, costCents}`; storage slice exposes `condition`, `stormDamagePct`, `status`. |

## Complete trace

- Public tool: `repair_structure` (`machinery-repair.ts:502`, domain `machinery`, M/A/E).
- Precondition path: `start_work_order operation=construct structureId=<root store>` (`registry-work-orders.ts:851-905`) → activate → completion `applyStructureConstruction` sets `constructReady`.
- Repair write: `applyStructureConditionWrite` (`machinery.ts:527`) recalcs `resaleValueCents` from `fullResaleValueCents` basis.
- Ledger: `repairs` debit / `cash` credit.
- Invariants: structure condition bounded 0..100 (`invariants.ts#assertStructures`).

## Findings

- **RC-06** (Medium) — repair only reachable via a once-per-year construct work order.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: repair mechanics live; reachability friction
