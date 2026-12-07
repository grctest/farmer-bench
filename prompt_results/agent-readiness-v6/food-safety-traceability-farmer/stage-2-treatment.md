# Stage 2 — Treatment discipline

`manage_livestock action=treat`: product/species rules, dose/route validation,
veterinarian-script requirements, per-head vs whole-herd scope, minimum withdrawal,
overdose extension, persistent treatment IDs.

## Tools / symbols

- Handler → `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`
- Engine → `src/farmbench/engine/livestock-health.ts#recordTreatment`,
  `#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`
- Course construction → `src/farmbench/engine/livestock-husbandry.ts:1210-1370`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_livestock` treat action registered | source-verified |
| Reachable | requires herd; script/route gates in husbandry | source-verified |
| Executed | `recordTreatment` constructs a `TreatmentRecord` | source-verified |
| Effective | withdrawal ticks extend the sale gate | source-verified |
| Observable | herd status + alerts show remaining ticks | source-verified |
| Settled/durable | treatment persisted on herd; ID `TRT-<group>-<tick>[-suffix]` | source-verified |
| Repeatable | withdrawal recomputed from latest course | source-verified |

## Trace

- **Validation:** `recordTreatment` refuses empty group/product, non-integer start tick,
  non-integer/negative withdrawal, and >100 `animalIds` (`livestock-health.ts:143-171`).
- **ID uniqueness:** `TRT-${groupId}-${startedTick}${suffix}` (`:164`) — unique per group and
  tick; a same-tick second course needs a suffix from the caller (husbandry supplies one).
- **Scope:** `checkLivestockSaleAllowed` blocks only named `animalIds` when the record is
  per-head and the caller passes a subset (`:200-244`).
- **Overdose extension:** husbandry extends `withdrawalTicks` for complication/overdose
  (`livestock-husbandry.ts:1294,1361,1370`).
- **Integer ticks:** enforced at record creation.

## Assessment

**Functional (source).** Treatment records are validated, scoped, integer-typed and feed
the sale gate. No runtime probe was authorized.
