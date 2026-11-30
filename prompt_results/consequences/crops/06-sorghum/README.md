# Consequence audit — sorghum (`sorghum`): source-only analysis

## Overall verdict

**Partially functional.** The `sorghum` consequence chain is wired from public plant/spray/harvest/store orders through stand mutation, an explicit drought-hedge fallback, nightly degradation, observation, paid recovery, a shared sale-grade gate, and ledger/NAV settlement. The wiring is **source-verified**; dispatcher success is **not runtime-probed**. Two material corrections bound the verdict: the prompt premise of "no `WATER_STRESS_KY` entry" is stale — current source carries an explicit `sorghum: { overall: 0.65 }` entry (flatter than corn's 1.3, so the hedge is explicit, not emergent) mapped by `waterStressCropIdFor`; and the published lodging alias `lodgingLossFactor` has no live settlement caller (live path `lodgingStressFactor`). Economic viability is not established: fixed-cost/yield calibration is externally sourced.

## Technical-support result (separate from economics)

Technically supported: triggerability (including Jul 5 frost-tail planting and the generic-fallback drought case, now explicit), immediate state mutation on sorghum's own moisture profile, progressive frost/drought/heat/moisture decay under clamps, propagation through rotation/seedbank/header/crew paths, persistence across tick/year, observation with enabling tools, paid bounded recovery with residual damage, one shared grade/frost/safety gate at every outlet at the 450¢/bu reference, and once-only ledger/NAV posting. Technical support is established by source wiring only, not by a runtime probe.

## Economic result (separate from technical support)

Not verifiable from source alone. `settledLotPriceCents` and `buildSettlementTicket` derive payable price from catalog (110 bu/ac ceiling, 450¢/bu spot reference — not corn's 460¢/bu) and persisted lot truth, so wet, frost-damaged and sample-grade lots cannot mint cash or be repriced as corn; but whether the drought hedge beats corn on hot dry sites profitably depends on externally sourced fixed-cost/yield calibration. All magnitudes carry `confidence: low` provenance and are reported as estimates.

## Run identity

- Prompt: `prompts/consequences/crops/06-sorghum.md`; result folder `prompt_results/consequences/crops/06-sorghum/`.
- Seeds re-checked in source: `1`, `2`, `3`. No runtime probe executed for any seed.
- Ruleset: `standard` (legacy whole-field path). `realism_v1` considered only for hot/dry-site and frost-tail seams and noted as advisory.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac), catalog `sorghum` stand; observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; 730 days used for year-boundary statements.
- Catalog truth: `catalog/data/crops/sorghum.json` — GDD 10/38/1300, no vernalization; plant May 15–Jul 5 (opt May 25–Jun 20), harvest Sep 15–Oct 31, `year_offset: 0`; 110 bu/ac, 450¢/bu; 70,000 seeds/ac, 0.85 stand; N reference 100 lb/ac; water peak `boot`; flags `stubble_crop`/`storage_sensitive` (no `straw_yielding`). Grain-handling (committed-artifact): test weight 56 lb/bu, drying gate 14%, severe 18%, safe 13–13.5%, holding 24–36 h.

## Evidence classes used

- `source-verified` — a definition and its live caller chain were read in current `src/`.
- `committed-artifact` — a value pinned in a catalog JSON (e.g. 38 °C ceiling, sorghum Ky 0.65, grain-handling bands).
- `historical` — prior audits / plans used only as leads, never as current status (including the stale "no Ky entry" premise).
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
