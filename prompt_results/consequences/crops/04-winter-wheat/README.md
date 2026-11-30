# Consequence audit — winter wheat (`winter_wheat`): source-only analysis

## Overall verdict

**Partially functional.** The `winter_wheat` consequence chain is wired from public plant/spray/harvest/store orders through vernalization-gated stand mutation, nightly degradation, observation, paid recovery, a shared sale-grade gate, and ledger/NAV settlement. The wiring is **source-verified**; dispatcher success is **not runtime-probed**. One genuine Critical source gap keeps the verdict below fully functional: `year_offset = 1` places harvest near run days 551–566, and `src/farmbench/tools/registry-work-order-harvest.ts` returns `OUTSIDE_HARVEST_WINDOW` with `reason: year-offset harvest is unreachable in a 365-day run` — a source-derived proof that the cross-year harvest cannot complete on the default 365-day horizon (see [findings-and-fixes.md](findings-and-fixes.md) F-WW-01). Economic viability is not established: fixed-cost/yield calibration is externally sourced and not proven here.

## Technical-support result (separate from economics)

Technically supported on a 730-day horizon: triggerability (including Oct 5 late plant and warm-autumn chill failure), vernalization-gated immediate state (`vegetative` hold, no phantom grain/straw), progressive Ky/shatter/sprout/DON degradation under clamps, propagation via rotation/seedbank/shared capacity, persistence across Day 365, observation with enabling tools, paid bounded recovery, one shared grade/mycotoxin/DON gate at every outlet, and once-only ledger/NAV posting split across years one and two. On the default 365-day horizon the harvest and settlement legs are unreachable by construction. Technical support is established by source wiring only, not by a runtime probe.

## Economic result (separate from technical support)

Not verifiable from source alone. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` and `src/farmbench/engine/elevator.ts#buildSettlementTicket` derive payable price from catalog (80 bu/ac ceiling, 600¢/bu spot reference) and persisted lot truth, so distressed or DON-suspect lots cannot mint cash; but whether a neglected or recovered winter-wheat chain is profitable depends on externally sourced fixed-cost/yield calibration. Autumn costs (seed 1.35M seeds/ac, N 90 lb/ac, field work) post in year one while revenue posts in year two, so any 365-day profit read is structurally incomplete.

## Run identity

- Prompt: `prompts/consequences/crops/04-winter-wheat.md`; result folder `prompt_results/consequences/crops/04-winter-wheat/`.
- Seeds re-checked in source: `1`, `2`, `3`. No runtime probe executed for any seed.
- Ruleset: `standard` (legacy whole-field path). `realism_v1` considered only for winter-survival seams and noted as advisory.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac), catalog `winter_wheat` stand; observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 730 days for every harvest claim (365 days structurally insufficient given `year_offset = 1`).
- Catalog truth: `catalog/data/crops/winter_wheat.json` — GDD 0/25/1650 with `vernalization_included: true`; plant Aug 25–Oct 5 (opt Sep 1–20), harvest Jul 5–20 with `year_offset = 1`; 80 bu/ac, 600¢/bu; 1.35M seeds/ac, 0.85 stand; N reference 90 lb/ac; water peak `heading`; flags `stubble_crop`/`storage_sensitive`/`straw_yielding`. All magnitudes carry `confidence: low` provenance and are reported as estimates.

## Evidence classes used

- `source-verified` — a definition and its live caller chain were read in current `src/`.
- `committed-artifact` — a value pinned in a catalog JSON or `docs/reference/` file (e.g. grain-handling thresholds, 600 h chill requirement).
- `historical` — prior audits / plans used only as leads, never as current status.
- `runtime-probed` — none in this audit; no dispatcher probe was authorized.

## Gate verdicts

| Gate | File | Verdict | Evidence class |
|---|---|---|---|
| 1 Triggerable and reachable | [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) | Partially functional | source-verified |
| 2 Immediate and stateful | [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md) | Fully functional | source-verified |
| 3 Progressive and bounded | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) | Fully functional | source-verified |
| 4 Propagating | [gate-04-propagating.md](gate-04-propagating.md) | Fully functional | source-verified |
| 5 Persistent | [gate-05-persistent.md](gate-05-persistent.md) | Partially functional | source-verified |
| 6 Observable and actionable | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) | Fully functional | source-verified |
| 7 Recoverable at real cost | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) | Fully functional | source-verified |
| 8 Valued and refused correctly | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) | Fully functional | source-verified + committed-artifact |
| 9 Settled and durable | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) | Partially functional | source-verified |
| 10 Repeatable and economical | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) | Partially functional | source-verified + committed-artifact |

## Supporting documents

- [causal-chain-matrix.md](causal-chain-matrix.md) — eleven scenario rows with the exact shared-contract columns.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked gaps with exact symbol fixes and paired regressions.
- [verification.md](verification.md) — explicit no-runtime-probe statement, symbols verified, replay/year-boundary assertions, and what remains unverified.
