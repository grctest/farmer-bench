# Stage 6 - NAV haircut

Question: does structure damage actually lower asset value and NAV, and is repair worthwhile?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Damage lowers resale at the write.** `applyStructureConditionWrite` recomputes `resaleValueCents` from the stamped full-condition basis and current condition (`src/farmbench/engine/machinery.ts:574-586`), and `applyStructureWeatherDamage` uses it (`src/farmbench/engine/infrastructure-assets.ts:1350-1355`).
- **NAV prices the write-down.** `computeNav` carries structures at `structureNavBasisCents` plus the signed environmental-quality bucket, where `structureConditionCents` sums `resale - fullResale` (`src/farmbench/engine/scoring.ts:463-481,607-610,818-835`). A damaged structure therefore reduces NAV, and a structure at condition 0 writes off its whole resale.
- **Repair is a real paid path.** `repair_structure` (`src/farmbench/tools/registry/machinery-repair.ts:500-655`) charges `fullConditionBasis * gain / 100` (so it cannot mint NAV by pricing from the written-down value), posts `repairs` debit / `cash` credit, restores condition through the same canonical write, reduces `stormDamagePct`, and clears linked storage failures at full condition.
- **Repair has a price and a cap.** Gain is capped at 25 points per call (`STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT`, `src/farmbench/tools/registry/machinery-repair.ts:47,570`), and the tool refuses at full condition.
- **Post-outage operations are handled elsewhere.** Grid outage, generator refuel and export settlement are separate systems (`src/farmbench/engine/power-system.ts`), and a storm's outage is registered as an incident with a mitigation tool (`src/farmbench/engine/events.ts:1145-1180`).

## What is broken or missing

1. **Repair is gated on a completed loader construct work order bound to the structure.** `repair_structure` returns `PRECONDITION_FAILED` unless `structure.constructReady === true`, a completed `construct` order with `effectData.structureId === structureId` matches `structure.lastConstructWorkOrderId`, a delivered loader machine exists and is not grounded/out of service/laid up (`src/farmbench/tools/registry/machinery-repair.ts:514-560`). An agent without a loader or a spare operator cannot repair panels at all; the status tool does not disclose this chain (WD-04).
2. **No insurance path for structures.** The insurance engine (policies, claims, adjuster holds) covers crop and other enterprises; nothing in `src/farmbench/engine/insurance.ts` prices a storm-damaged structure, so the only recovery is repair. The prompt's "insurance or repair paths" resolves to repair only.
3. **The NAV write is real but the damage is not exposure-scoped**, so every structure is written down by every event (WD-01), and fire can write down every structure twice over (WD-02).
4. **Settlement fails open when the structure is missing** (`src/farmbench/engine/diversified-enterprises.ts:902`), so a lost structure can keep paying full energy revenue even though NAV no longer carries it (WD-08).

## Fixes

- Expose a repair quote (cost, blockers, required machinery/operator) and surface the construct-order precondition in `get_structure_status`; consider allowing a contractor construct order so a loader-less farm has a path.
- Add structure damage cover to the insurance seam (policy on structure id, claim on storm event, adjuster hold), or document explicitly that structures are self-insured.
- Fix WD-01, WD-02 and WD-08.
