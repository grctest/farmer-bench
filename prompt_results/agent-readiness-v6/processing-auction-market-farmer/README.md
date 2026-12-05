# 73 — Processing-and-auction-market farmer: audit index

Overall verdict (source-traced, runtime NOT re-probed): **Partially functional**

| Axis | Result |
|---|---|
| Technical support | Partially functional — processor/auction/cull/process/sell_product loops are source-traceable to Night settlement, but `send_to_processing` cannot select a herd (PA-01), future-pickup capacity is booked today (PA-03), the two processor handlers price differently (PA-04), and quote previews do not match settlement (PA-05). |
| Economic viability | **Not verifiable** — no authorized fixed-seed run was performed. Committed reference seeds 1–3 are unprofitable in `README.md` (committed-artifact); that generic result neither proves nor disproves this persona. |

Evidence basis: source-verified unless labelled committed-artifact/historical. Seed/ruleset/horizon for any runtime claim: none (no probe authorized/run); prompt horizon is 365 days, single ruleset per `README.md`. Prompts' post-remediation notes re-checked in source: both processor handlers do call `processorCapacityForState`/`processorDeliverySlots`, and `settleDueProcessing` has a Night caller — those refuted suspicions are NOT re-reported.

## Stages
- [1 Orientation](1-orientation.md) — Partially functional
- [2 Processor path](2-processor-path.md) — Partially functional
- [3 Auction path](3-auction-path.md) — Functional with findings (source-traced)
- [4 Sale gates](4-sale-gates.md) — Partially functional (core parity, documented exceptions)
- [5 Weight advice](5-weight-advice.md) — Partially functional (advisory only)
- [6 Settlement](6-settlement.md) — Partially functional
- [7 Profit and repeatability](7-profit-repeatability.md) — Not verifiable (economics)

## Findings
[findings-and-fixes.md](findings-and-fixes.md) — PA-01 (herdId, still open, Medium), PA-03 capacity cross-day booking (Medium), PA-04 divergent processor handlers (Medium), PA-05 decoupled quotes (Medium), PA-06 caller transport uplift (Medium), PA-02 head alias (Low), PA-07 weight advice (Low), PA-08 auction unsold discards gate state (Low). PA-02/03 in the prompt's shorthand are not described there; new IDs above are defined in findings-and-fixes.md and PA-01 is the prompt's still-open item.

## Verification
[verification.md](verification.md) — methods, §1 lat list, symbol/caller checks, unresolved runtime items. No tests/lint/checks were run (per operator constraint); no source/tests/catalogs/lat.md/prompts modified.
