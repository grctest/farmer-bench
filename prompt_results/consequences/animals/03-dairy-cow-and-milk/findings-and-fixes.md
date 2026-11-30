# Findings and fixes — dairy cow and milk

Severity model: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## DAIRY-01 — Low

**Finding.** `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` has no caller outside its own definition. The live sale path re-derives head-weighted tank temperature inline at `src/farmbench/tools/livestock/registry-livestock-sales.ts:782-789`, and the tick uses `dairyTankTick`; `enterpriseAlerts` re-derives `tankDumpNotice`. The helper's `coolingOk`/`dumpShare` readout is therefore not the published observation, though the underlying values are live. Localized helper drift, source-verified.

**Fix.** Call `bulkTankObservation(welfareHerds)` from `get_dairy_status` (or from `buildObservation`) and publish its `tankTempC`, `coolingOk` and `dumpShare` as one authority, replacing the duplicated inline mean in the sale gate.

**Positive regression.** Assert that `get_dairy_status`, `buildObservation` and the sale gate report the same tank temperature, cooling flag and dump share for a mixed-temperature herd set.

**Negative regression.** Pass a caller `tankTempC` to `sell_product` and assert it appears in `ignoredArgs` and cannot alter the published or enforced temperature.

## DAIRY-02 — Medium

**Finding.** `src/farmbench/tools/livestock/registry-livestock-sales.ts:819` passes `tankTempC: Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` into `milkAndBlock`, so the `TEMPERATURE` branch of the unified gate can never fire at sale. Warm milk is still discounted through graded `tankDumpShare`/`milkSpoilageShare` and a full-dump `COOLER_FAILURE` code at line 1042, so the consequence is not lost, but the collect gate and sale gate no longer share one temperature authority. Partial mechanic / fragile guard, source-verified.

**Fix.** Pass the real head-weighted `milkTankTempC` into `milkAndBlock` on the sale path; keep `tankDumpShare` and `milkSpoilageShare` as the graded discount after the gate, and return a single `TEMPERATURE`-derived code with `temperatureC` in its data.

**Positive regression.** At 6 C, assert the sale returns the temperature block with the real temperature before any graded discount; at 9 C assert a full-dump refusal.

**Negative regression.** At 3 C, assert no block and no discount; assert a caller `tankTempC=9` on a cool herd is ignored and cannot refuse a sound lot.

## DAIRY-03 — High

**Finding.** No dairy-fire or milk/wash-water spill consequence exists. `src/farmbench/engine/dairy-operations.ts#dairyTankTick` models temperature only; no consumer in `src/farmbench/engine/` or `src/farmbench/tools/` writes fire damage or spill contamination to cows, milk lots, the parlor/bulk-tank structure or a liability. The prompt requires an explicit gap record rather than inferring a spill from a tank dump. Source-verified.

**Fix.** Add persisted `herd.fireDamage` and a `lot.contaminated` seam consumed by `dairyTankTick`/`sellLivestockProduct`, plus a paid `manage_dairy action=clean_spill/repair_fire` handler posting through `postLedgerEntry` and preserving residual grade/history.

**Positive regression.** Trigger a bounded milkhouse fire and pay repair: assert cow health, milk quantity, structure condition and a discounted grade until recovery completes.

**Negative regression.** Pass a caller `fireDamage=false` after a real event and sell: assert the persisted damage still refuses/discounts; assert no charge on a herd with no event.

## DAIRY-04 — Medium

**Finding.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` returns unchanged state under `standard` unless `enableDisposalCompounding` is set. Dairy mortalities therefore do not accrue the documented nightly fine/outbreak path in the default identity of this audit. Hidden-state limitation, source-verified.

**Fix.** Either enable compounding under `standard` with bounded, once-only posting keyed to death movement ids, or publish the disabled status in `get_dairy_status` so an agent knows an uncollected dairy carcass carries no compounding charge under the active ruleset.

**Positive regression.** With compounding enabled, leave a dairy mortality past deadline: assert one capped fine and that `chooseDisposalMethod` stops further charges.

**Negative regression.** Under `standard`, assert repeated Night calls post no fine and no duplicate liability; assert the disabled state is disclosed if disclosure is chosen.

## DAIRY-05 — Medium

**Finding.** `src/farmbench/engine/livestock-cohorts.ts#dairyPerCow` and `#advanceDairyCows` are reached only from `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` under `cohort`/`individual` detail via `src/farmbench/engine/run-config.ts#resolveLivestockDetail`. Under the default `herd` detail, SCC and mastitis are aggregate `HerdState` fields; one mastitic cow is not individually traced into the tank. Partial mechanic, source-verified.

**Fix.** In the `herd`-detail tick, derive an aggregate `scc`/`mastitis` contribution from any diseased or treated dairy cow before `deriveMilkComponents` and stamp the contribution on the collected lot, so the commingled-lot gate carries per-cow cause without enabling full individual tables.

**Positive regression.** Under `herd` detail, introduce one high-SCC cow: assert the collected lot's `scc` rises and `milkGrade`/`milkSettlementMultiplier` discount it.

**Negative regression.** With all cows healthy, assert no SCC uplift and unchanged baseline `standard` state; assert individual-detail results remain unchanged.

## Verified as current (not findings)

- `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor` removes 15% per missed session and floors at zero; the tick caps `missedMilkings` at 3, so a later session cannot restore lost yield.
- `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` freezes `milkFatPct`, `milkProteinPct`, `scc`, `grade` and `netPriceMultiplier` on the lot at collection; `settledMilkPricingFromLots` prevents later herd SCC movement from repricing the shipment.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` lists caller `scc`, `grade`, `milkFatPct`, `milkProteinPct`, `netPriceMultiplier` and `antibioticScreenPositive` in `ignoredCallerArgs` and rejects caller price args.
- `milkHoldStatus` is checked for every dairy herd of the product species, including a culled herd with zero head, so culling does not launder a held lot.
- `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents` posts a ledger loss at a full nightly dump rather than silently deleting inventory.
- `src/farmbench/engine/livestock-reportable.ts#dairyHpaiMilkHoldTicks` and `#applyDairyHpaiMilkHold` date the hold from a calibrated constant, never from a caller argument.
- `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear` clears only neonatal counters and does not heal an adult cow.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` and `#UNSOUND_LOT_GRADES` block unsound milk/carcass lots at donation and consumption outlets.
