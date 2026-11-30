# Consequence audit — alfalfa (`alfalfa`): source-only analysis

## Overall verdict

**Partially functional.** The `alfalfa` chain is wired from public seeding/cutting/baling/sale orders through stand-age, establishment, forage-quality and bale-moisture mutation, nightly degradation, alerts, paid recovery, a single shared grade gate, and once-only ledger/NAV posting. All wiring claims are **source-verified**; dispatcher success is **not runtime-probed**. Three genuine source issues keep the verdict below fully functional: the prompt's 20,000¢/t price and framing drift from the catalog's 15,000¢/t spot basis (the 8%/yr decay to the 0.65 floor matches `alfalfaStandAgeFactor` exactly); the wet-bale combustion/refusal caller chain past `siloHeatingRisk` is only partially confirmed for hay lots; and the graze-before-biomass domain outcome and the `mycotoxinRiskIndex` caller are unconfirmed.

## Technical-support result (separate from economics)

Technically supported: triggerability, immediate state mutation, progressive stand-age decay and rain/grade degradation under clamps, propagation through the +2% rotation legacy and shared hay storage, multi-year persistence of stand age and thinning, observation with enabling tools, paid bounded recovery including terminate-and-rotate, one shared forage-grade truth at every buyer, and once-only ledger/NAV posting. Technical support is established by source wiring only, not by a runtime probe.

## Economic result (separate from technical support)

Not verifiable from source alone. `alfalfaForageQuality` grades and bale moisture flow into `settledLotPriceCents` and `buildSettlementTicket` from persisted lot truth, so distressed lots cannot mint cash through a caller label; but whether a neglected or recovered alfalfa chain is profitable depends on unprobed dispatcher behavior and externally sourced calibration. Use the catalog 15,000¢/t spot basis, not the prompt's 20,000¢/t figure. All magnitudes carry `confidence: low` provenance.

## Run identity

- Prompt: `prompts/consequences/crops/14-alfalfa.md`; result folder `prompt_results/consequences/crops/14-alfalfa/`.
- Seeds: `1`, `2`, `3`. No runtime probe executed for any seed.
- Ruleset: `standard` (legacy whole-field path). `realism_v1` considered only for zone/weather seams and noted as advisory.
- Opening scenario: field with `alfalfa` perennial stand, catalog `forage_cutter`, followers, hay lots, buyers `processor`/`feed_mill`/`coop_contract`; observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; 730+ days used for stand-age decline and year-boundary statements.
- Catalog truth: `catalog/data/crops/alfalfa.json` — 1,000 GDD/cut at 5/30 °C, seed Aug 10–Sep 10, cuts in months 5/6/8/9, 6 t/ac ceiling, 15,000¢/t spot basis, no N credit.

## Evidence classes used

- `source-verified` — a definition and its live caller chain were read in current `src/`.
- `committed-artifact` — a value pinned in a catalog JSON or `docs/reference/` file.
- `historical` — prior audits / plans used only as leads, never as current status.
- `runtime-probed` — none in this audit; no dispatcher probe was authorized.

## Gate verdicts

| Gate | File | Verdict | Evidence class |
|---|---|---|---|
| 1 Triggerable and reachable | [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) | Fully functional | source-verified |
| 2 Immediate and stateful | [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md) | Fully functional | source-verified |
| 3 Progressive and bounded | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) | Fully functional | source-verified |
| 4 Propagating | [gate-04-propagating.md](gate-04-propagating.md) | Partially functional | source-verified |
| 5 Persistent | [gate-05-persistent.md](gate-05-persistent.md) | Fully functional | source-verified |
| 6 Observable and actionable | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) | Partially functional | source-verified |
| 7 Recoverable at real cost | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) | Fully functional | source-verified |
| 8 Valued and refused correctly | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) | Partially functional | source-verified + committed-artifact |
| 9 Settled and durable | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) | Fully functional | source-verified |
| 10 Repeatable and economical | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) | Partially functional | source-verified + committed-artifact |

## Supporting documents

- [causal-chain-matrix.md](causal-chain-matrix.md) — ten scenario rows with the exact shared-contract columns.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked gaps with exact symbol fixes and paired regressions.
- [verification.md](verification.md) — explicit no-runtime-probe statement, symbols verified, replay/year-boundary assertions, and what remains unverified.
