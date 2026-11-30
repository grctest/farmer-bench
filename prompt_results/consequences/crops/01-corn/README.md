# Consequence audit — corn (`corn`): source-only analysis

## Overall verdict

**Partially functional.** The `corn` consequence chain is wired from public work order through stand/soil/lot mutation, nightly degradation, observation, paid recovery, a single shared sale-grade gate, and ledger/NAV settlement. The wiring is **source-verified**; dispatcher success is **not runtime-probed**. Two genuine source gaps keep the verdict below fully functional: the live lodging-loss path uses `[[src/farmbench/engine/yield.ts#lodgingStressFactor]]` while `[[src/farmbench/engine/timing-curves.ts#lodgingLossFactor]]` is an unwired advisory alias, and the published legacy water-stress helper `[[src/farmbench/engine/yield.ts#waterStressFactor]]` has no production caller (the live path is `[[src/farmbench/engine/yield.ts#WATER_STRESS_KY]]` with `[[src/farmbench/engine/yield.ts#etDeficitYieldFactor]]`). Economic viability is not established: the committed reference year is unprofitable on seeds 1–3 and fixed-cost/yield calibration is externally sourced.

## Technical-support result (separate from economics)

Technically supported: triggerability, immediate state mutation, progressive degradation under clamps, propagation through rotation/seedbank/continuous-corn/share paths, persistence across tick/year, observation with enabling tools, paid bounded recovery, one shared grade/mycotoxin gate at every grain outlet, and once-only ledger/NAV posting. Technical support is established by source wiring only, not by a runtime probe.

## Economic result (separate from technical support)

Not verifiable from source alone. `[[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]` and `[[src/farmbench/engine/elevator.ts#buildSettlementTicket]]` derive payable price from catalog and persisted lot truth, so distressed lots cannot mint cash; but whether a neglected or recovered corn chain is profitable depends on externally sourced fixed-cost/yield calibration. The committed reference (`docs/reference/scripted-year-baseline.json`) is unprofitable on all three published seeds: seed 1 −23,045,970, seed 2 −27,508,202, seed 3 −16,597,981 cents.

## Run identity

- Prompt: `prompts/consequences/crops/01-corn.md`; result folder `prompt_results/consequences/crops/01-corn/`.
- Seeds re-checked in source: `1`, `2`, `3`. No runtime probe executed for any seed.
- Ruleset: `standard` (legacy whole-field path). `realism_v1` considered only for microclimate/frost-pocket seams and noted as advisory.
- Opening scenario: `[[src/farmbench/engine/scenario.ts#buildStartingState]]`, field `F-001` (40 ac), catalog `corn` stand; observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; 730 days used for year-boundary statements.
- Catalog truth: `catalog/data/crops/corn.json` — GDD 10/30/1425, no vernalization, plant Apr 15–Jun 5 (opt Apr 25–May 20), harvest Sep 20–Nov 10, 220 bu/ac, 460¢/bu, N reference 148 lb/ac, flags `row_crop`/`stubble_crop`/`storage_sensitive`. All magnitudes carry `confidence: low` provenance and are reported as estimates, not calibrated truth.

## Evidence classes used

- `source-verified` — a definition and its live caller chain were read in current `src/`.
- `committed-artifact` — a value pinned in a catalog JSON or `docs/reference/` file (e.g. grain-handling thresholds, reference NAVs).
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

- [causal-chain-matrix.md](causal-chain-matrix.md) — twelve scenario rows with the exact shared-contract columns.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked gaps with exact symbol fixes and paired regressions.
- [verification.md](verification.md) — explicit no-runtime-probe statement, symbols verified, replay/year-boundary assertions, and what remains unverified.
