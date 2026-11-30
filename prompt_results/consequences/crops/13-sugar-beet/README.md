# Consequence audit — sugar beet (`sugar_beet`): source-only analysis

## Overall verdict

**Partially functional.** The `sugar_beet` chain is wired from public plant/harvest/sale orders through stand, sucrose/tare, clamp and lot mutation, nightly regrading, alerts, paid recovery, a single shared grade gate, and once-only ledger/NAV posting. All wiring claims are **source-verified**; dispatcher success is **not runtime-probed**. Three genuine source gaps keep the verdict below fully functional: `sugarBeetStorability` and `rootHoldingDays` in `crop-quality.ts` are non-exported helpers reachable only through `rootHoldingWindowStatus`, with no dedicated paid clamp-protection action located; `CONTRACT_GATED_CROPS` is an alias of `CONTRACT_DISCOUNTED_CROPS`, so an uncontracted beet lot settles at the priced 0.8x spot fallback instead of facing a hard cooperative refusal; and the defoliation-timing work-order gate is scope-checked but its mistiming consequence caller is unconfirmed.

## Technical-support result (separate from economics)

Technically supported: triggerability, immediate state mutation, progressive sucrose decay and tare rise under clamps, propagation through rotation pressure and clamp lots, persistence across tick and year boundary, observation with enabling tools, paid bounded recovery, one shared sucrose/tare grade truth at every outlet, and once-only ledger/NAV posting. Technical support is established by source wiring only, not by a runtime probe.

## Economic result (separate from technical support)

Not verifiable from source alone. `sugarBeetValueFactorForMeasuredQuality` clamps the value factor to 0.75–1.2 and `settledLotPriceCents` derives payable price from persisted lot truth, so distressed lots cannot mint cash through a caller label; but whether the above-1 factor can lift cash above the base 4,800¢/t, and whether a neglected or recovered beet chain is profitable, depends on unprobed dispatcher behavior and externally sourced calibration. All magnitudes carry `confidence: low` provenance.

## Run identity

- Prompt: `prompts/consequences/crops/13-sugar-beet.md`; result folder `prompt_results/consequences/crops/13-sugar-beet/`.
- Seeds: `1`, `2`, `3`. No runtime probe executed for any seed.
- Ruleset: `standard` (legacy whole-field path). `realism_v1` considered only for zone/frost seams and noted as advisory.
- Opening scenario: field with `sugar_beet` stand, catalog `beet_defoliator_lifter`, `coop_contract` buyer, clamp lots; observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; 730 days used for rotation and year-boundary statements.
- Catalog truth: `catalog/data/crops/sugar_beet.json` — GDD 4.4/30/1550, plant Mar 25–Apr 30 (opt Apr 1–20), harvest Sep 20–Nov 15, 35 t/ac ceiling, 4,800¢/t cooperative-contract basis, N reference 150 lb/ac, flags `root_crop`.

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
| 3 Progressive and bounded | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) | Partially functional | source-verified |
| 4 Propagating | [gate-04-propagating.md](gate-04-propagating.md) | Fully functional | source-verified |
| 5 Persistent | [gate-05-persistent.md](gate-05-persistent.md) | Fully functional | source-verified |
| 6 Observable and actionable | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) | Partially functional | source-verified |
| 7 Recoverable at real cost | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) | Partially functional | source-verified |
| 8 Valued and refused correctly | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) | Partially functional | source-verified + committed-artifact |
| 9 Settled and durable | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) | Fully functional | source-verified |
| 10 Repeatable and economical | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) | Partially functional | source-verified + committed-artifact |

## Supporting documents

- [causal-chain-matrix.md](causal-chain-matrix.md) — ten scenario rows with the exact shared-contract columns.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked gaps with exact symbol fixes and paired regressions.
- [verification.md](verification.md) — explicit no-runtime-probe statement, symbols verified, replay/year-boundary assertions, and what remains unverified.
