# Stage 7 — Profit

The persona's success criterion is that a fixed-seed 365-day year rewards dodging anthesis heat and shatter losses. It does not: the published reference years are strongly unprofitable on every seed, and there is no heat/shatter driver or scenario that demonstrates a profitable edge. Even where heat kill *does* fire, the agent cannot see it coming or attribute the loss, so a "heat-aware" policy is not measurably better than a naive one.

## What works

- The simulation runs a full 365-day/1460-tick year deterministically and scores dual-basis NAV (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`, `scoring.ts#scoreFarmRun`; [[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]]).
- A heat-killed field loses ~98 % of potential yield, so *when the kill fires* it is highly consequential and a real avoidance incentive exists in principle (`agronomy.ts:1109-1123`; `crop-completion.ts:786-789`).
- Harvest delay/dryness does reduce bushels through `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:226-255`), so timely harvesting can recover real yield in dry years.
- The season/dispatcher infrastructure to compare attempts exists (`season/manager.ts#planSeasonAttempts`, `runner/dispatcher.ts#invokeTool`, `runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS`; [[lat.md/season-workflows#Planning]], [[lat.md/runner-scripts#Lifecycle drivers]]).

## What is broken or missing for an AI agent

- **No profitable fixed seed.** `docs/reference/scripted-year-baseline.json` records seeds 1/2/3 with `profitCents` −5,634,594 / −5,100,325 / −4,928,778 and `profitable: false` on all three; one harvested lot each. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed-cost/yield calibration is outstanding and no profitability floor is enforced. `scripts/check-reference-year.ts` verifies reproducibility but explicitly does not enforce profitability.
- **No heat/shatter strategy to score.** `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts` and `runner/personas.ts` contain no heat, shatter, flowering or anthesis entry; the calibrated extreme packs are option flags for data, not playable scenarios. There is no published score band for a heat-aware strategy. [[lat.md/runner-scripts#Stress packs and scenario families]]
- **The edge is unobservable and therefore unrewarded.** With no predicted flowering date (stage 1), no heat alert at anthesis (stage 4) and no shatter risk (stage 5), an agent cannot reliably choose the planting date or harvest timing that the persona depends on; even a correct choice barely moves NAV because the calibrated factors are dead (F-01/F-04).
- **Runtime verification unavailable here.** All `bun` entry points fail with injected `EIO reading ...` on `src/farmbench/*.ts`, so no fresh seed-1 dispatcher probe could confirm a heat-aware policy end-to-end. Findings rest on source and the committed baseline; this is recorded, not papered over. [[lat.md/validity#Publication gates]]

## How to fix

- After F-01/F-02/F-04 land, add a `flowering_heat_shatter` lifecycle driver and a fixed-seed counterfactual (early vs late planting × timely vs delayed harvest) asserting that heat/shatter-aware play beats a naive planter in harvested bushels and NAV.
- Rebalance fixed draw/rent/capital economics or yield so a documented profitability floor can be enforced in `scripts/check-reference-year.ts` and the V-gates; [[lat.md/validity-evidence#Baselines]] already identifies this as the shared external-data gap.
- Publish a heat/shatter reference band (`LIFECYCLE_DRIVERS`/`DRIVER_BANDS`, `runner/lifecycle-drivers.ts`) and gate it with a metamorphic relation: hotter flowering ⇒ lower yield; later dry harvest ⇒ lower yield; both holding other draws fixed.
- Re-run the audit with a working runtime to replace source-verified conclusions with seed-1 dispatcher measurements.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json:14-45`; `README.md:3-7`; `clock.ts#PHASE_WINDOWS`; `calendar.ts#TICKS_PER_CROP_YEAR`; `scoring.ts#scoreFarmRun`; `agronomy.ts:1109-1123`; `crop-completion.ts:786-818`; `harvest-moisture.ts:226-255`; `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`, `runner/personas.ts` (no heat/shatter entries); `scripts/check-reference-year.ts`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
