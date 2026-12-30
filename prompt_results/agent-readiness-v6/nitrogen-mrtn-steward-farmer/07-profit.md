# 7. Profit

## Scope

Determine whether the recorded 365-day year rewards right-rate, right-time nitrogen and punishes over-application through cost, loss, and quality. Separate technical support from persona economics, repeat a second application/harvest cycle, and verify terminal nutrient mass balance, ledger, NAV, and invariants rather than inferring profit from a reference farm.

Evidence class: **source-verified** (current tree, 2026-12-29). Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year` (two-field corn/soybean, 365 days / 1,460 ticks). See [README.md](README.md).

## Technical support (source-verified channels)

| Gate | Channel | Where the nitro decision lands | Evidence |
|---|---|---|---|
| Cost | Purchase + consumption | `order_input` debits input expense; fertilizer completion debits `fertilizer` and credits `inventory` at consumed lot value | `registry-work-order` completion, `ledger.ts` |
| Loss (over-application / timing) | Soil loss + retention | `updateSoilWithFlux` applies `dailyDenitrificationLossKgHa`, `dailyNitrogenMineralizationKgHa`, `nitrateLeachingKgHa`; `nitrogenRetentionForApplication` cuts wet-spring/incorporation/split loss | `src/farmbench/engine/soil.ts#updateSoilWithFlux` (line 521); `crop-nutrients.ts` |
| Quality | Sufficiency and burn | `nutrientQuality` = min sufficiency × burn × fruit-set, folded into `dailyQualityProduct`/`cumulativeQuality`, read by `biologicalYield`; barley protein uses `barleyProteinPctFromNitrogen` | `crop-nutrients.ts` lines 297–303; `phenology.ts#dailyQualityProduct` |
| Sale | Grade/moisture/price | Harvest lot graded/dried by `harvest.ts`; sale paths price settled lots from persisted grade, not caller labels | `crop-completion-harvest.ts`; `market-sale-paths.ts` |
| NAV | Inventory + cash | `computeNav` includes cash and inventory book value; `scoreFarmRun` reconciles opening and terminal NAV | `src/farmbench/engine/scoring.ts#computeNav`; `#scoreFarmRun` |
| Invariants | Persistence | `assertStateInvariants` → `assertSoils` rejects duplicate soil-test ids and invalid/non-finite soil state; `nutrientMassBalance` exists as a helper but has **no production caller** (tests only) | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `soil.ts#nutrientMassBalance` |

## Source-verifiable economic mechanics

- **Right rate.** `applyCropNutrientUptake` draws soil N against a beta-shaped demand; insufficient pool lowers `nitrogenStressFactor` → `nutrientQuality` → `cumulativeQuality` → biological yield. Over-application burns: `burnFactorsForSoil` uses a 1.4× total-demand threshold (`N_BURN_RATIO_TRIGGER`), cutting quality. So right-rate nitrogen is rewarded and over-application penalized on the yield/quality channel.
- **Right time.** Fall anhydrous is gated (`FALL_N_GATED`), wet-spring retention scales by precipitation, split-N rewards distinct stages (0.67/0.75/1.0), and top-dress past flowering is refused. These reduce the nutrient value of a badly timed order through `nitrogenRetentionForApplication`.
- **Export accounting.** `settleCropNutrientsAtHarvest` caps removal at the current pool, so realized yield cannot drive a negative pool; `assertStateInvariants` rejects non-finite/negative soils.
- **Repeat cycle.** A second application/harvest cycle is structurally supported (work-order ids, `fieldHistory` four-season retention), but the recorded manure credit is not crop-year scoped (see N29-M2) and `nutrientMassBalance` is not enforced.

## Economic result

**Not established (not re-probed).**

- No fixed-seed 365-day dispatcher run was executed (no operator authorization), so no claim is made that this persona turns a profit on any seed.
- Source arithmetic can show the unreachable fall-adjusted rate (N29-R1) and the nitrate-credit parity defect (V29-04); it cannot prove that a full nitrogen-steward season reaches terminal state or positive NAV.
- Generic reference profitability is not evidence for this persona.

## Stage verdict

**Not verifiable** — technical support is **partially functional** (see stage documents); persona economics are not re-probed.

