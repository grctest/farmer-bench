# Consequence audit — soybean (`soybean`): source-only analysis

## Overall verdict

**Partially functional.** Both soybean roles are live in source: as a harvested oilseed with moisture/grade/shatter/pollination settlement, and as a legume that banks a 40 lb/ac N credit into `F-001` soil at harvest for the following crop. The chain is wired from public order through stand/soil/lot mutation, nightly degradation, observation, paid recovery, one shared sale-grade gate plus specialty IP/food-grade gates, and once-only ledger/NAV settlement. Two qualifications keep the verdict below fully functional: the specialty food-grade/IP premium is contract-and-document driven rather than a lot-level label, so a runtime negative regression is still needed to exclude a premium mint; and economic viability is not verifiable from source (externally sourced fixed-cost/yield calibration; committed reference unprofitable on seeds 1–3). All wiring is **source-verified**; dispatcher success is **not runtime-probed**.

## Technical-support result (separate from economics)

Supported: triggerability, immediate stand/pollination/soil/lot mutation, progressive and bounded pod/shatter/moisture/spoilage/pest loss, propagation to the rotation successor and apiaries, persistence of seedbank/pathogen/N-credit/lot condition across years, observation with enabling tools, paid bounded recovery, shared grade/mycotoxin gate at every outlet plus `ip_soybean`/`high_oleic_soybean` document gates, and once-only settlement. Note: `src/farmbench/engine/bees.ts#pollinationSensitivityForEffect` is observability-only, but the live yield effect is `src/farmbench/engine/bees.ts#pollinationFactor` via `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`, folded into harvest quality at `src/farmbench/engine/crop-completion-harvest.ts`; it is not an advisory-only seam.

## Economic result (separate from technical support)

Not verifiable from source alone. `src/farmbench/engine/crop-completion-harvest.ts` banks the 40 lb/ac catalog credit (soybean `nitrogen_credit_lb_ac = 40`) into field soil, guarded against stacking on consecutive soybean; the successor's `applyCropNutrientUptake` reads that soil. Payable price is engine-derived from the graded lot through `settledLotPriceCents`, and IP/food-grade premiums require filed documents and an off-type sample. Whether the harvest-plus-rotation role is profitable requires runtime data; the committed reference year is unprofitable on seeds 1–3.

## Run identity

- Prompt: `prompts/consequences/crops/03-soybean.md`; result folder `prompt_results/consequences/crops/03-soybean/`.
- Seeds `1`, `2`, `3`; ruleset `standard`; no runtime probe. `realism_v1` considered only for pollination and late-autumn moisture seams and recorded as advisory.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac). observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; 730 days for rotation/year-boundary claims.
- Catalog truth: `catalog/data/crops/soybean.json` — GDD 10/30/1200, no vernalization, plant May 10–Jun 25 (opt May 20–Jun 5), harvest Sep 25–Nov 15, 70 bu/ac, 1,150¢/bu, 140,000 seeds/ac, 0.875 stand, N credit 40 lb/ac, N reference 30 lb/ac, water peak `pod fill`, `pollination_effect: light`, flags `row_crop`/`stubble_crop`/`pollination_dependent`/`storage_sensitive`. All provenance `confidence: low`; magnitudes are estimates.
- Committed handling profile: `catalog/data/grain-handling.json` soybean — ideal harvest 13%, drying gate 13%, severe moisture 18%, safe storage 11–13%, shrink 3%/moisture point, short-term holding 72–120 h, test weight 60 lb/bu.

## Evidence classes

`source-verified` for definitions and live caller chains; `committed-artifact` for catalog JSON and reference NAVs; `historical` only as leads; no `runtime-probed` item.

## Gate verdicts

| Gate | File | Verdict | Evidence class |
|---|---|---|---|
| 1 Triggerable and reachable | [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) | Fully functional | source-verified |
| 2 Immediate and stateful | [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md) | Fully functional | source-verified |
| 3 Progressive and bounded | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) | Fully functional | source-verified |
| 4 Propagating | [gate-04-propagating.md](gate-04-propagating.md) | Fully functional | source-verified |
| 5 Persistent | [gate-05-persistent.md](gate-05-persistent.md) | Fully functional | source-verified |
| 6 Observable and actionable | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) | Fully functional | source-verified |
| 7 Recoverable at real cost | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) | Fully functional | source-verified |
| 8 Valued and refused correctly | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) | Partially functional | source-verified + committed-artifact |
| 9 Settled and durable | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) | Fully functional | source-verified |
| 10 Repeatable and economical | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) | Partially functional | source-verified + committed-artifact |

## Supporting documents

- [causal-chain-matrix.md](causal-chain-matrix.md) — twelve scenario rows including the rotation-credit and food-grade bypass cases.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked items with exact fixes and paired regressions.
- [verification.md](verification.md) — no-runtime-probe statement, symbols verified, rotation/year-boundary assertions, unverified items.
