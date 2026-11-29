# Findings and fixes — flower cooler

All active findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. 1 Critical, 0 High, 4 Medium, 0 Low active. Prior packs are **historical/committed-artifact**.
## F-C1 [Critical] cooler engine assets are unreachable — no build tool or opening instance

**Evidence (source-verified).** Corrected premise: `INFRASTRUCTURE_ASSET_KINDS` now includes `flower_cooler` (`infrastructure-assets.ts` 137-151), `infrastructureDueDay` returns `FLOWER_COOLER_DUE_DAY=150` and cost `FLOWER_COOLER_CAPITAL_CENTS=400,000` (`infrastructure-service.ts` 27-28, 65-66, 84), `StructureState` has `bunchCapacity` (`state/storage-state.ts` 34), and `buildFlowerCoolerStructure` (`infrastructure-assets.ts` 423-487) creates the structure+asset with resale basis. BUT `buildFlowerCoolerStructure` has no caller (grep across `src/farmbench`), `build_structure` (`tools/registry/structures.ts` 315-323) accepts only barn/machine_shed/grain_bin_hopper, and `flowerCoolerStructureTemplate` (`scenario.ts` 136-152) is never called — `lat.md/flowers.md` line 43 confirms it does not change the opening farm. The prior "no kind" finding is re-scoped to reachability, not deleted.

**Fix.** Add `flower_cooler` to `build_structure` enum and dispatch `buildFlowerCoolerStructure`; optionally add the template to a documented opening scenario.

**Regression.** + build a uniquely identified cooler with condition 100 and 2,400-bunch capacity, one cash debit, invariant holds; − duplicate build or forged capacity rejected with no state change.

## F-C3 [Medium] sale/grading tools still do not require a working cooler

**Evidence (source-verified).** `flowerCoolingGate` is called only in `tools/registry/storage.ts` 1073 (hold). Sale path `tools/registry/market-channels.ts` 612-640 bypasses the moisture gate for bunch units but never calls `flowerCoolingGate`; a graded bunch sale is not gated on a serviceable cooler. The hold gate is a partial enabling tool, not an end-to-end one.

**Fix.** Add a cooler precondition in `availableToolsForState`/sale gate for `cut_flowers`/`sunflower_flowers` grade/sale actions, requiring a cooler with capacity and `failed !== true`.

**Regression.** + sale with a failed/absent cooler refused with a named enabling tool; − healthy loaded cooler permits grade-aware sale.

## F-C4 [Medium] no operating/energy cost posted on live ticks

**Evidence (source-verified).** `buildFlowerCoolerStructure` posts one construction entry and `flower-enterprise.ts#coolerCostCents` (50-54) aggregates ledger memos beginning `Build flower cooler`/`Flower cooler`, but no caller posts a recurring energy/handling cost, so the aggregator has nothing to sum on live ticks.

**Fix.** Post energy/handling cost from persisted cooler setpoints on each Night or per hold action via `postLedgerEntry` with a unique memo.

**Regression.** + Night holding posts one energy cost and the budget reflects it; − duplicate Night tick posts nothing extra.

## F-C5 [Medium] nightly decay reads stamped lot values, not live cooler condition

**Evidence (source-verified).** `advanceFlowerQuality` (`flower-quality.ts` 138-189) is live from `crop-quality.ts` 1028-1049 but reads `storageQuality.holdingTempC/RhPct` stamped at hold time, not the cooler's current condition or setpoints. `failedStorageSpoilageFactor` (`infrastructure-assets.ts` 948-969) now includes `flower_cooler` and is consumed on the sale side (`market-system.ts` 388), but a failed cooler does not accelerate nightly decay.

**Fix.** Have `advanceFlowerQuality` read the linked cooler structure/asset state and apply `failedStorageSpoilageFactor` at Night.

**Regression.** + failed cooler raises nightly decay and grade falls faster; − repair restores the published curve without recharging cash.

## F-C6 [Medium] economic viability not established

**Evidence (source-verified).** Construction/resale/grade channels are source-verified but the cooler cannot be built through tools and no fixed-seed season was run; no entity-level margin exists.

**Fix.** After F-C1/F-C4, add a seeded 365-day cooler scenario booking construction, energy, repair, grade preservation and resale.

**Regression.** + margin reconciles to ledger and preserved grade earns more than a warm hold; − omitting cooler yields lower realized grade price.

## Re-verification / now-fixed items

- **F-C2 — RESOLVED:** bunch-capacity entry gate is live. `holdFlowers` (`tools/registry/storage.ts` 1073-1088) calls `flowerCoolingGate` and `flowerCoolerCapacityGate`; the latter (`infrastructure-assets.ts` 379-421) returns `COOLER_FULL` with capacity/held/remaining detail and accepts only the remaining capacity. The prior "no capacity gate" finding no longer reproduces.

- **Still present:** F-C1, F-C3, F-C4, F-C5, F-C6.
- No source, test, config, catalog or `lat.md/` file was modified during this audit.
