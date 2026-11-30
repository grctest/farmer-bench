# Consequence audit — corn early hybrid (`corn_early`): source-only analysis

## Overall verdict

**Partially functional.** The `corn_early` chain is reachable and settles through the same public work-order → stand/soil/lot → night → observation → recovery → sale → ledger path as full-season corn, and the deliberate `corn` aliases are mostly live. Two source gaps prevent a fully functional verdict. First, `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop` collapses `corn_early` to `corn`, so settlement applies the full-season calibrated window (DOY 110–125, late tiers 0.005 then 0.015/day) instead of the hybrid's distinct `PLANTING_SLOPES.corn_early` optimum day 115 / 0.012/day late slope; the advertised early-window frost-escape trade-off is not distinctly priced at settlement. Second, `src/farmbench/engine/drying.ts#effectiveGradeForLot` and `#clearWetClockIfDry` look up grain-handling profiles by exact `crop_id === lot.productId`, and `catalog/data/grain-handling.json` has a `corn` profile but no `corn_early` profile, so a dried/aerated hybrid lot never clears its wet-holding clock. Wiring is **source-verified**; dispatcher success is **not runtime-probed**. Economics are not verifiable from source alone.

## Technical-support result (separate from economics)

Supported: triggerability through public orders, immediate stand/soil/lot mutation, progressive degradation under clamps (though with the timing-curve collapse), propagation through shared pests/continuous-corn/rotation and the `ip_corn` buyer, persistence across tick/year, observation with enabling tools, paid bounded recovery (with the wet-clock caveat), and once-only settlement. All are source-wired, not probed. The 195 bu/ac ceiling, 1,250-GDD maturity, 0.55 disease resistance (`src/farmbench/engine/varieties.ts#varietiesForCrop`, SKU `corn_early_95rm`) and 9,408¢/ac seed cost (versus corn's 9,800¢/ac, a −4% seed cost) are committed catalog facts.

## Economic result (separate from technical support)

Not verifiable from source alone. The frost escape is a real calendar fact (Sep 5–Oct 15 harvest versus corn's Sep 20–Nov 10), but whether it pays for the lower ceiling and cheaper seed requires a runtime counterfactual under the same frost event. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` and `src/farmbench/engine/elevator.ts#buildSettlementTicket` alias `corn_early → corn` for pricing, so a hybrid lot settles at the corn market quote; the committed reference year is unprofitable on seeds 1–3.

## Run identity

- Prompt: `prompts/consequences/crops/02-corn-early.md`; result folder `prompt_results/consequences/crops/02-corn-early/`.
- Seeds `1`, `2`, `3`; ruleset `standard`; no runtime probe. `realism_v1` used only where frost-pocket microclimate seams matter, recorded as advisory.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac). observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; 730 days for year-boundary claims.
- Catalog truth: `catalog/data/crops/corn_early.json` — GDD 10/30/1250, no vernalization, plant Apr 10–May 25 (opt Apr 15–May 5), harvest Sep 5–Oct 15, 195 bu/ac, 460¢/bu, N ref 150 lb/ac, flags `row_crop`/`stubble_crop`/`storage_sensitive`, water peak `tassel`. All provenance `confidence: low`; magnitudes are estimates.

## Alias inventory verified at live call sites

| Alias target | Live call site | Effect on identity |
|---|---|---|
| `corn` (seed bushel weight) | `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` | seed count from bu/ac; identity kept |
| `corn` (calibrated planting curve) | `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop` | **collapses distinct early window/slope** |
| `corn` (market price) | `src/farmbench/engine/markets.ts#marketCrop` | price only; identity kept |
| `corn` (elevator profile) | `src/farmbench/engine/elevator.ts#buildSettlementTicket` | moisture/drying gate only |
| `corn` (harvest handling profile) | `src/farmbench/engine/crop-completion-harvest.ts` | drydown/moisture only |
| `corn` (TP late-timing curve) | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | distinct `corn_early` entry exists but is bypassed at settlement |
| `corn` (approved IP seed SKU) | `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` | `seed-corn_early` normalized to `seed-corn`; off-type gate must still catch a hybrid |
| `corn` (disease/pest groups) | `src/farmbench/engine/pests.ts` | `cropIds` include both ids |
| **none** (grain-handling / wet-clock) | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#clearWetClockIfDry` | **gap: no alias, no profile → clock never clears** |

## Evidence classes

`source-verified` for definitions plus live caller chains; `committed-artifact` for catalog JSON and reference NAVs; `historical` only as leads; no `runtime-probed` item.

## Gate verdicts

| Gate | File | Verdict | Evidence class |
|---|---|---|---|
| 1 Triggerable and reachable | [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) | Fully functional | source-verified |
| 2 Immediate and stateful | [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md) | Fully functional | source-verified |
| 3 Progressive and bounded | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) | Partially functional | source-verified |
| 4 Propagating | [gate-04-propagating.md](gate-04-propagating.md) | Partially functional | source-verified |
| 5 Persistent | [gate-05-persistent.md](gate-05-persistent.md) | Fully functional | source-verified |
| 6 Observable and actionable | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) | Partially functional | source-verified |
| 7 Recoverable at real cost | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) | Partially functional | source-verified |
| 8 Valued and refused correctly | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) | Partially functional | source-verified + committed-artifact |
| 9 Settled and durable | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) | Fully functional | source-verified |
| 10 Repeatable and economical | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) | Partially functional | source-verified + committed-artifact |

## Supporting documents

- [causal-chain-matrix.md](causal-chain-matrix.md) — twelve scenario rows, including the frost-escape counterfactual and alias bypass.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked alias gaps with exact fixes and regressions.
- [verification.md](verification.md) — no-runtime-probe statement, symbol verification, year-boundary assertions, unverified items.
