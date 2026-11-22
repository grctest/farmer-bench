# Stage 5 — Yield and profit

The scoring question: does a fixed-seed 365-day year make texture-driven water physics consequential? **Only partly.** The water-holding channel and the parcel soil-class ceiling do reach harvest yield, but the infiltration side of the persona is inert, so a texture-aware agent has no exploitable edge that the benchmark measures. The committed reference year is unprofitable on all three seeds, and no texture counterfactual or scenario exists.

## What works

- Yield settlement is real and auditable. `soilClassYieldMultiplier(field.soilClass)` is computed at planting completion (`src/farmbench/engine/crop-completion.ts:485`), stored on the stand (`:574,642,719`), and multiplied into `yieldPotential` alongside planting fitness, seed quality and population (`engine/yield.ts:12-20`). The class table is catalog-backed (`catalog/data/realism/grading.json`; B = 0.85 for the starting field). [[lat.md/enterprise-economics#Varieties and soil grading]]
- Daily water stress reaches realized yield through the quality product (`agronomy.ts:1124-1146` → `phenology.ts:302-327,341-348` → `crop-completion.ts:786-789`), so texture-derived field capacity/wilting point are genuinely consequential at harvest. [[lat.md/crops#Yield and harvest]]
- The season runs the full horizon: 4 phases × 365 days = 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), and scoring always returns both holding and forced-liquidation NAV bases (`engine/scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]] [[lat.md/scoring#NAV and outcomes]]
- A committed reproducibility artifact exists: `docs/reference/scripted-year-baseline.json` pins opening NAV 26,586,000 cents and terminal NAVs for seeds 1/2/3 with final hashes. [[lat.md/runner-scripts#Scripted farm driver]] [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-10 — no fixed seed is profitable.** `docs/reference/scripted-year-baseline.json`: profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots:1`. `README.md:3-7,48` and [[lat.md/validity-evidence#Baselines]] say fixed costs/yields still need external calibration and `scripts/check-reference-year.ts` enforces no profitability floor. Texture-aware irrigation can shave a stress day here or there, but cannot overcome a ~$50k structural deficit, so the benchmark cannot distinguish the persona from a naive planter.
- **The persona's mechanism cannot move the score.** Because `infiltrationCapacityMm`/`hydraulicConductivityMmPerHour` are dead (F-01), rain behaves identically on every texture; because only one loam field exists (F-05), there is no within-run texture contrast; and because waterlogging is frozen (F-03), the only live texture channel is water holding. The soil-class ceiling that does reach cash is parcel-class, not texture-derived.
- **No texture scenario, driver or counterfactual.** `LifecycleDriverId`/`LIFECYCLE_DRIVERS` and `SCENARIOS` cover weather/market/operational families, not a texture-response arm ([[lat.md/runner-scripts#Lifecycle drivers]]). There is no test or driver asserting that a texture-aware irrigation policy beats a naive one on seed 1, and the calibration/regression gates do not include a texture band ([[lat.md/validity#Calibration and performance]]).
- **Even the favorable signals are provisional.** The soil-class table is explicitly `evidenceStatus: 'provisional'` / `external-review-pending` (`soil-grading.ts:64-75`), water-right defaults are provisional (`water-rights.ts:38-45`), and the texture-class proxy is a three-way guess (`leases.ts:45-50`). An agent optimizing on these numbers is optimizing on estimates the engine itself labels uncalibrated.

## How to fix

- After F-01–F-05 land, add a `texture_response` lifecycle driver/scenario with paired coarse- vs fine-textured fields and assert a published NAV/yield band where the texture-aware irrigation arm beats a naive fixed-schedule arm on seed 1.
- Add a counterfactual test (using `counterfactual.ts#compareArchivedOutcomes` mechanics) that changes only `soil.texture`, holds seed/planting/irrigation constant, and verifies different realized yield; publish the result as [[lat.md/validity-evidence#Baselines]] evidence.
- Rebalance fixed draw/rent/capital or yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates so a working physics strategy can be demonstrated to pay; regenerate `docs/reference/scripted-year-baseline.json` only through the reviewed `bun run reference:year` path. [[lat.md/validity#Publication gates]]
- Replace the provisional soil-class, water-right and texture-proxy constants with catalog-backed, source-registered values before treating the texture edge as calibrated. [[lat.md/catalog-domains#Registers and realism data]]

## Evidence

Source-verified: `crop-completion.ts:485,574,642,719,786-789`; `yield.ts:12-20`; `agronomy.ts:1124-1146`; `phenology.ts:302-327,341-348`; `soil-grading.ts:64-75`; `water-rights.ts:38-45`; `docs/reference/scripted-year-baseline.json`; `README.md:3-7,48`; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`, `scoring.ts#scoreFarmRun`. Runtime seeded probe unavailable (environment EIO), see folder README.
