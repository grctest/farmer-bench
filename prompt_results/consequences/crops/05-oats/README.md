# Consequence audit — oats (`oats`): source-only analysis

## Overall verdict

**Partially functional.** The `oats` consequence chain is wired from public plant/spray/harvest/store orders through 32 lb/bu bushel-accounted stand mutation, nightly degradation, observation, paid recovery, a shared sale-grade gate, and ledger/NAV settlement. The wiring is **source-verified**; dispatcher success is **not runtime-probed**. Genuine source gaps keep the verdict below fully functional: the published lodging alias `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` has no live settlement caller (the live path is `src/farmbench/engine/yield.ts#lodgingStressFactor`), and the legacy helper `src/farmbench/engine/yield.ts#waterStressFactor` is advisory-only (the live path is `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over `src/farmbench/engine/yield.ts#WATER_STRESS_KY`). Economic viability is not established: fixed-cost/yield calibration is externally sourced.

## Technical-support result (separate from economics)

Technically supported: triggerability (including the 2.5 bu/ac bushel-debited seed path on plant and replant), immediate state mutation with the 32 lb/bu basis preserved, progressive frost/Ky/shatter/mould decay under clamps, propagation through rotation/seedbank/companion paths, persistence across tick/year, observation with enabling tools, paid bounded recovery with residual damage, one shared grade/mould-safety gate at every outlet, and once-only ledger/NAV posting. Technical support is established by source wiring only, not by a runtime probe.

## Economic result (separate from technical support)

Not verifiable from source alone. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` and `src/farmbench/engine/elevator.ts#buildSettlementTicket` derive payable price from catalog (90 bu/ac ceiling, 400¢/bu spot reference, oats grain-handling profile — not a 56/60 lb/bu default) and persisted lot truth, so low-test-weight, wet and mouldy lots cannot mint cash; but whether a neglected or recovered oats chain is profitable depends on externally sourced fixed-cost/yield calibration. All magnitudes carry `confidence: low` provenance and are reported as estimates.

## Run identity

- Prompt: `prompts/consequences/crops/05-oats.md`; result folder `prompt_results/consequences/crops/05-oats/`.
- Seeds re-checked in source: `1`, `2`, `3`. No runtime probe executed for any seed.
- Ruleset: `standard` (legacy whole-field path). `realism_v1` considered only for cool-site and wet-harvest seams and noted as advisory.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac), catalog `oats` stand; observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; 730 days used for year-boundary statements.
- Catalog truth: `catalog/data/crops/oats.json` — GDD 4.4/29/1100, no vernalization; plant Mar 20–Apr 25 (opt Apr 1–15), harvest Jul 5–25, `year_offset: 0`; 90 bu/ac, 400¢/bu; seed 2.5 bu/ac, 0.85 stand; N reference 60 lb/ac; water peak `boot`; flags `stubble_crop`/`storage_sensitive`/`straw_yielding`. Grain-handling (committed-artifact): test weight 32 lb/bu, drying gate 13%, severe 16%, safe 12–13%, holding 120–168 h.

## Evidence classes used

- `source-verified` — a definition and its live caller chain were read in current `src/`.
- `committed-artifact` — a value pinned in a catalog JSON (e.g. 32 lb/bu basis, 2.5 bu/ac rate, grain-handling bands).
- `historical` — prior audits / plans used only as leads, never as current status.
- `runtime-probed` — none in this audit; no dispatcher probe was authorized.

## Gate verdicts

| Gate | File | Verdict | Evidence class |
|---|---|---|---|
| 1 Triggerable and reachable | [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) | Fully functional | source-verified |
| 2 Immediate and stateful | [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md) | Fully functional | source-verified |
| 3 Progressive and bounded | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) | Partially functional | source-verified |
| 4 Propagating | [gate-04-propagating.md](gate-04-propagating.md) | Fully functional | source-verified |
| 5 Persistent | [gate-05-persistent.md](gate-05-persistent.md) | Fully functional | source-verified |
| 6 Observable and actionable | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) | Fully functional | source-verified |
| 7 Recoverable at real cost | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) | Fully functional | source-verified |
| 8 Valued and refused correctly | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) | Fully functional | source-verified + committed-artifact |
| 9 Settled and durable | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) | Fully functional | source-verified |
| 10 Repeatable and economical | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) | Partially functional | source-verified + committed-artifact |

## Supporting documents

- [causal-chain-matrix.md](causal-chain-matrix.md) — eleven scenario rows with the exact shared-contract columns.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked gaps with exact symbol fixes and paired regressions.
- [verification.md](verification.md) — explicit no-runtime-probe statement, symbols verified, replay/year-boundary assertions, and what remains unverified.
