# 08 — Evidence and settlement

**Intent.** `lat.md/crops.md#Yield and harvest:19-23` and `lat.md/precision-agronomy.md#Vertebrate pests:47`: pest pressure feeds `fieldPestQuality`/`fieldPestSuppression` as a trailing factor, so a threshold-driven treatment must change crop quality → yield → cash/NAV, not just emit a notice.

**Live chain to settlement.** `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `wildlifeFieldFactor(field, context.completedClock, seed)` as the trailing factor of `fieldPestQuality(...)` (verified by grep: import and call sites; live line numbers shifted during concurrent edits, so symbols are cited). `fieldPestQuality` feeds daily quality accumulation (`phenology.ts#dailyQualityProduct`) → `cumulativeQuality` → `harvest.ts#harvestedYield`/`crop-completion` settlement. `wildlifeFieldFactor` itself (`wildlife.ts:241-283`) sums `pressure × damagePerAnimalDay × (1 - controlEfficacy)` over vulnerable species, caps at `MAX_WILDLIFE_DAMAGE_SHARE = 0.4`, and returns `1 - capped`.

**Observed (`probe-main.ts`, seed 1 day 97, corn on F-001, hidden deer 0.34).**

| Field state | `wildlifeFieldFactor` |
|---|---|
| No wildlife seam | `1` |
| Scout-only seam (observation, no control) | `1` |
| Same field + deer fence (efficacy 0.78) | `0.962` |

The `0.962` is a real ~3.8% quality haircut that reaches settlement. But the first two rows expose the inversion: line 252 of `wildlife.ts` is `if (wildlife.controls.length === 0) return 1;`, so a scouted field with high hidden pressure suffers **zero** damage until a control is installed. The control both costs 208000¢ and *creates* the damage it then partly suppresses — the opposite of "treatment prevents loss." An optimizing agent never treats. This is finding F1 and it is the central defect of this slice.

**Crop-pest contrast (works).** `spray_field` is genuinely threshold-gated (`probe-threshold.ts`: `BELOW_ACTION_THRESHOLD` when stored `treatment.treat` is false), so for weeds/insects/disease the decision-to-settlement chain is intact. The wildlife branch lacks that decision (F3).

**Other settlement facts.** `install_wildlife_control` posts a balanced crop_protection/cash ledger entry and recomputes `finance.cashCents`; NAV fell by exactly the control cost in `explore.ts`. No separate "damage saved" credit exists, so the ledger shows only the cost side of a wildlife treatment.

**Verdict.** Broken for the audited lens. Pressure changes quality only through a control, and the control is a net loss. Evidence is real state (not a notice), but the incentive is inverted.

**Fix.** F1: delete the no-control early return, apply pressure whenever the seam exists and the crop is in a vulnerable window, with default suppression 1; then a control reduces existing damage and can pay for itself. Add a seed-1 regression test asserting `factorScoutOnly < 1` at high pressure and `factorWithControl > factorScoutOnly`. F3 adds the payback check that makes the resulting cash trade rational.
