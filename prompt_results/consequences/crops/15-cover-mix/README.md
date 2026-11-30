# Consequence audit — cover mix (`cover_mix`): source-only analysis

## Overall verdict

**Partially functional.** The `cover_mix` chain is wired from public interseeding/termination/grazing orders through intercrop, biomass/GDD, `weedSeedbank`, soil-N and service-credit mutation, nightly and seasonal degradation, alerts, paid recovery, a no-sale settlement that posts only the service credit, and once-only ledger/NAV posting. All wiring claims are **source-verified**; dispatcher success is **not runtime-probed**. Three genuine source gaps keep the verdict below fully functional: the null-price refusal branch inside `settledLotPriceCents`/`buildSettlementTicket` is unconfirmed by caller, so the no-cash-mint claim rests on the catalog null price rather than a verified gate; the 5,000¢/ac service-credit field-year watermark against double-claim is unconfirmed; and the premature-grazing domain outcome (no N credit, including the no-herd seam) is unconfirmed.

## Technical-support result (separate from economics)

Technically supported: triggerability, immediate state mutation, progressive biomass/seedbank/service-credit effects under clamps, propagation through `advanceWeedSeedbank` and lost N/quality to follower fields, persistence of unterminated stands and seedbanks across the year boundary, observation with enabling tools, paid bounded recovery, the unsellable-by-design posture with service-credit-only economics, and once-only ledger/NAV posting. Technical support is established by source wiring only, not by a runtime probe.

## Economic result (separate from technical support)

Not verifiable from source alone, and by design there is no sale revenue to verify. The only economics are `soilServiceCreditCents` (5,000¢/ac catalog basis), the 38 lb/ac N credit, +2% quality and −0.05 weed pressure, each posted once. Whether the service legacy outweighs seed and labour cost is unprobed and externally calibrated. All magnitudes carry `confidence: low` provenance.

## Run identity

- Prompt: `prompts/consequences/crops/15-cover-mix.md`; result folder `prompt_results/consequences/crops/15-cover-mix/`.
- Seeds: `1`, `2`, `3`. No runtime probe executed for any seed.
- Ruleset: `standard` (legacy whole-field path). `realism_v1` considered only for zone/frost seams and noted as advisory.
- Opening scenario: field with `cover_mix` intercrop (rye 70 / crimson clover 16 / oilseed radish 7 lb/ac), follower cash field, service-credit watermark, no buyer outlets; observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; 730 days used for weed-seedbank and year-boundary legacy.
- Catalog truth: `catalog/data/crops/cover_mix.json` — 750 GDD at 0/25 °C, interseed Sep 1–Oct 5, `INTERSEED` true, N credit 38 lb/ac, service credit 5,000¢/ac, `base_price` null (unsellable by design).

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
| 4 Propagating | [gate-04-propagating.md](gate-04-propagating.md) | Fully functional | source-verified |
| 5 Persistent | [gate-05-persistent.md](gate-05-persistent.md) | Fully functional | source-verified |
| 6 Observable and actionable | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) | Partially functional | source-verified |
| 7 Recoverable at real cost | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) | Partially functional | source-verified |
| 8 Valued and refused correctly | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) | Partially functional | source-verified + committed-artifact |
| 9 Settled and durable | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) | Partially functional | source-verified |
| 10 Repeatable and economical | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) | Partially functional | source-verified + committed-artifact |

## Supporting documents

- [causal-chain-matrix.md](causal-chain-matrix.md) — ten scenario rows with the exact shared-contract columns.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked gaps with exact symbol fixes and paired regressions.
- [verification.md](verification.md) — explicit no-runtime-probe statement, symbols verified, replay/year-boundary assertions, and what remains unverified.
