# Findings and fixes — dairy cow and milk

Severity model: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass, or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## DAIRY-C-01 — High

**Finding.** No dairy-fire or milk/wash-water spill consequence exists. `dairyTankTick` models temperature only; no consumer writes fire damage or spill contamination to cows, milk lots, parlor/tank structure, or a liability, and no paid dairy cleanup/repair handler exists. Source-verified absence (prompt requires explicit record, not inference from a dump).

**Symbols.** `src/farmbench/engine/dairy-operations.ts#dairyTankTick`

**Fix.** Add persisted `herd.fireDamage` plus `lot.contaminated` consumed by `dairyTankTick`/`sellLivestockProduct`, with a paid `manage_dairy` cleanup/repair handler posting via `postLedgerEntry` and preserving residual grade.

**Positive regression.** Trigger bounded milkhouse fire and pay repair: assert cow/milk/structure loss, posted cost, discounted grade until recovery.

**Negative regression.** Pass caller `fireDamage=false` after a real event and sell: assert persisted damage still refuses/discounts; clean herd shows no charge.

## DAIRY-C-02 — Medium

**Finding.** `advanceDisposalCompounding` returns unchanged state under `standard` unless `enableDisposalCompounding` is set, so dairy mortalities accrue no nightly fine/outbreak path in the default identity; only flat `chooseDisposalMethod` charges. Source-verified hidden-state limitation (opt-in by design).

**Symbols.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding; src/farmbench/engine/run-config.ts#enableDisposalCompounding`

**Fix.** Enable compounding under `standard` behind the cap with once-only posting keyed to death movement ids, or disclose the disabled state in dairy status.

**Positive regression.** With opt-in on, leave a dairy mortality past deadline: assert one capped fine and disposal stops further charges.

**Negative regression.** Under `standard`, assert repeated Night calls post no fine and no duplicate liability.

## DAIRY-C-03 — Medium

**Finding.** `dairyPerCow`/`advanceDairyCows` run only from `advanceHerdDetail` under cohort/individual detail via `resolveLivestockDetail`; under default `herd` detail SCC/mastitis are aggregate `HerdState` fields, so one mastitic cow is not individually traced into the tank. Source-verified partial mechanic.

**Symbols.** `src/farmbench/engine/livestock-cohorts.ts#dairyPerCow, #advanceDairyCows`

**Fix.** Derive an aggregate scc/mastitis contribution from diseased/treated dairy cows in the herd-detail tick before `deriveMilkComponents` and stamp it on the collected lot.

**Positive regression.** One high-SCC cow under herd detail: assert collected lot scc rises and grade/multiplier discounts it.

**Negative regression.** All-healthy herd: assert no uplift and unchanged baseline standard state; individual-detail results unchanged.

## Resolved since prior audit

- **DAIRY-01 (Low, bulkTankObservation uncalled)** — RESOLVED: `bulkTankObservation` now feeds `buildObservation` tank readouts; sale path reuses persisted `milkTank.tankTempC` as authority (`src/farmbench/engine/observe.ts#buildObservation call-sites; src/farmbench/tools/livestock/registry-livestock-sales.ts sale path`).
- **DAIRY-02 (Medium, sale clamps temp)** — RESOLVED: sale path passes real head-weighted `milkTankTempC` into the gate with graded `tankDumpShare`/`milkSpoilageShare` after it; caller `tankTempC` stays in ignored args (`src/farmbench/tools/livestock/registry-livestock-sales.ts sale path`).
- **DAIRY-03 (High, fire/spill gap)** — STILL OPEN: temperature-only tick confirmed again this wave (`see DAIRY-C-01`).
- **DAIRY-04 (Medium, disposal opt-in)** — STILL OPEN: gating confirmed again this wave (`see DAIRY-C-02`).
- **DAIRY-05 (Medium, herd-detail SCC partial)** — STILL OPEN: detail-gating confirmed again this wave (`see DAIRY-C-03`).

Resolved: 2; still open: 3.

## Verified as current (not findings)

- `missedMilkingFactor` removes 15% per session floored at zero with `missedMilkings` capped at 3; no double-session recovery — `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`.
- `collectLivestock` freezes fat/protein/scc/grade/multiplier on the lot; settled pricing blocks later repricing — `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`.
- Caller scc/grade/fat/protein/multiplier/screen args ignored or downgrade-only at `sellLivestockProduct` — `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- `milkHoldStatus` checked for every dairy herd of the species incl. zero-head culled herds; culling cannot launder a hold — `src/farmbench/engine/livestock-reportable.ts#milkHoldStatus`.
- `dumpedMilkLossCents` posts a ledger loss on full nightly dump — `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents`.
- HPAI hold dated from calibrated constant, never caller args — `src/farmbench/engine/livestock-reportable.ts#dairyHpaiMilkHoldTicks`.
- `resetColostrumForYear` clears neonatal counters only — `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear`.
- `lotConsumptionBlock`/`UNSOUND_LOT_GRADES` block unsound lots at donation/consumption — `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.
