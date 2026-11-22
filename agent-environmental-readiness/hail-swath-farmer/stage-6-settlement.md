# Stage 6 — Settlement

Do field-specific hail losses flow into harvested bushels, revenue, and any claims? **Yes at the aggregate level, but not as a field-attributed hail reconciliation the agent can audit.**

## What works

- Hail's `physicalQuality` multiply feeds `advanceFieldCrop` (`src/farmbench/engine/agronomy.ts:1002-1017,1136-1152`) and accumulates in `stand.cumulativeQuality`.
- Harvest uses that accumulated quality: `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`src/farmbench/engine/crop-completion.ts:786-788`), then `harvestToInventory` creates graded lots (`src/farmbench/engine/harvest.ts`, [[lat.md/crops#Yield and harvest]]). So a hail haircut really reduces bushels in the lot.
- Sale paths pay settled lot value: `qualityAdjustedPriceCents` / `GRADE_DISCOUNTS` in `src/farmbench/engine/market-sale-paths.ts` ([[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/marketing-channels#Elevator and freight]]) price the graded lot from settled value, with caller-supplied prices ignored, so lower hail-damaged yield and grade reach cash.
- Crop insurance settles on measured shortfall: `indemnityCents` (`insurance-engine.ts:163-170`) and `insuranceSettlementNight` (`:86-180`) compute actual bu/ac from harvested entries against APH × coverage, so hail-reduced yield increases indemnity when a timely, documented claim exists (F-07 caveat: claim is policy-level). [[lat.md/information-programs#Information, programs, and insurance#Insurance]]
- Scoring is deterministic and dual-basis: `scoreFarmRun` always returns holding and forced-liquidation NAV (`src/farmbench/engine/scoring.ts#scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]]).

## What is broken or missing for an AI agent

- **No field-level hail reconciliation.** No harvest result data echoes `hailDamagePct` or `hailSwathIntensity01` per field (F-04); the only durable hail marker is `deathCause:'hail'` on failed stands (`phenology.ts:37-38`). An agent cannot reconcile "field B lost X bu to the swath" from `get_fields`/`get_field_status` or a harvest result.
- **The 0.35 floor dampens the settlement signal** (F-02): because out-of-band fields also lose ≥17.5% quality, harvested bushels fall farm-wide on any hail day, so a counterfactual that merely moves the swath footprint may move NAV only slightly.
- **No revenue-side hail channel distinct from quality.** There is no separate hail-damage grade, dockage, or indemnity bucket keyed to the swath event; hail is indistinguishable from any other `physicalQuality` debit at settlement. [[lat.md/crops#Yield and harvest]]
- **F-11 — the published reference year does not isolate hail.** `docs/reference/scripted-year-baseline.json` shows one harvested lot per seed and all three seeds unprofitable; there is no hail-vs-no-hail or high-vs-low-exposure counterfactual, so no evidence exists that swath placement settles differently in NAV.

## How to fix

1. Persist a per-field `hailDamagePct` / `hailBushelsLostEstimate` at harvest from the stand's hail quality record (F-04) and echo it in the harvest work-order result data and `buildObservation` so the agent can audit the swath's effect.
2. Remove the intensity floor (F-02) so harvested-bushel differences across fields are large enough to be a real strategic signal.
3. Add a `hail` indemnity/quality bucket to the settlement reconciliation (or a labelled sub-field in the harvest result) so hail-attributed loss can be separated from water/nitrogen/pest debits without changing the dual-basis NAV rule.
4. Publish a seed-1 hail counterfactual: run identical plans with the swath shifted, assert field A vs field B harvested bushels and terminal NAV differ, and record the band in `scripts/check-reference-year.ts` / the V-gates ([[lat.md/validity-evidence#Baselines]]).

## Evidence

Source-verified; `agronomy.ts:1002-1017,1136-1152`; `crop-completion.ts:786-788`; `phenology.ts:37-38`; `market-sale-paths.ts#qualityAdjustedPriceCents`; `insurance-engine.ts:163-170`; `insurance-night.ts:86-180`; `scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json`; [[lat.md/crops#Yield and harvest]], [[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/information-programs#Information, programs, and insurance#Insurance]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/validity-evidence#Baselines]]. Runtime settlement probe unavailable (environment EIO), see folder README.
