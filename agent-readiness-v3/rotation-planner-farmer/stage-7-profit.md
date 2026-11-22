# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day year should reward a diverse rotation and punish a tight one through quality and yield, so that the rotation architect's sequence edge is real and profitable. `lat.md/crops#Yield and harvest` describes biological yield as potential × cumulative daily quality and names the continuous-corn ceiling; `lat.md/finance#Ledger` and `lat.md/finance#Night settlement` settle revenue/costs into NAV; `lat.md/scoring#NAV and outcomes` (via `lat.md/architecture#Run lifecycle`) is the terminal score. The root `README.md` already cautions that crop quality/yield factors are partial and uncalibrated and that the scripted year is evidence, not a profitability claim.

## What works now

- The measured loop settles: seed-1 probe completed all 1460 ticks (4 phases × 365 days) with year rollover to `yearIndex:1`; plant and harvest work orders settled and one `fieldHistory` record was written; NAV/cash/inventory were readable at the end.
- Quality does respond to rotation *in multi-year setups*: `refinedRotationQualityFactor` gives 0.781 for four straight corn years vs 1.019 for a diverse series (probe), and that factor multiplies `managementQuality` every tick (`agronomy.ts:1002`). So the mechanism that would reward diversity exists and is wired.
- Published reference (`docs/reference/scripted-year-baseline.json`, seed 1, `scripted_farm_year`, standard, 365 days, `outcome:"completed"`): opening NAV 26,586,000c; terminal 20,951,406c; profit **−5,634,594c (−$56,345.94)**; `harvestedCropLots: 1`.

## What is broken or missing now

- **Sequence cannot act inside the scored year (F-04, High).** History is appended at harvest *after* the crop's quality accrual and at the same `yearIndex` (`crop-completion.ts:1037/1060`); the reference year harvests exactly one lot. A 365-day horizon therefore contains one crop per field and no second-season crop for the rotation penalty to affect. Diversity vs tight sequence is economically identical within the score.
- **Continuous-corn yield ceiling does not function (F-05).** `continuousCornYieldFactor` is not called by harvest settlement; even in a multi-year run, continuous corn loses only the small `refinedRotationQualityFactor` quality hit, not the documented 5–15% yield penalty.
- **No profitability (F-01, Critical, still-open).** Seed 1 loses $56,345.94; fixed obligations exceed one 40-acre field's margin. This is external calibration (as the v3 crops-only audit also concluded), not something the rotation planner can fix by sequencing.
- **Amendment crash (F-02)** can end the run before scoring if the agent tries to re-baseline a plan (stage 6).
- The persona cannot verify its own edge (F-03): no acceptance/diversity readouts are exposed, so "profit by diversity" is not observable or steerable mid-season.

## Exact fixes

1. To make rotation scoreable in one year, allow more than one crop cycle per field per year where agronomically valid (e.g. a short-season second crop) **or** change the scoring horizon/rotation memory so within-year previous-crop history feeds the next planting's `managementQuality`. Concretely: at planting (`crop-zone-commit.ts` / crop-completion plant path), compute `refinedRotationQualityFactor(field.fieldHistory, cropId)` from the *already-harvested crops of the current year* and store it on the stand as an initial management-quality factor.
2. Wire `continuousCornYieldFactor` into `crop-completion.ts` harvest settlement (stage 5 fix 1) so the documented ceiling is real.
3. Profitability requires external fixed-cost/yield calibration (publish a profitable reference seed before claiming the strategy is playable); keep the scripted baseline labelled as evidence until then.
4. Add a two-year fixed-seed A/B probe (diverse vs tight corn-on-corn) to `docs/reference/` that reports the quality/NAV gap; this is the acceptance evidence for "sequence pays".
