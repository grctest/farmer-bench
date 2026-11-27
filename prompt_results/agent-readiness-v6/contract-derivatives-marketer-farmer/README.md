# Contract and derivatives marketer — agent readiness v6 (source-only)

Source-only audit of the elevator-contract and options-hedge tech tree through the public tool surface; no runtime success or persona profitability is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — forward signing, roll/cancel bands, collections, appeal evidence, plans/forecasts and Night margin marking are live with engine-marked prices; repeated `settle_option` on an expired short re-posts margin (money mint), and the physical-grain hedge constraint is persona intent rather than an enforced gate.
- **Economic viability:** Not verifiable — no fixed-seed 365-day price-locking probe was run.

## Scope

Seven stages of prompt 35 §3; elevator contracting and hedging only, no co-op membership/patronage, crop production depth or processing.

## Method and evidence

- Assigned prompt read in full; non-test `lat.md/` implementation map plus root `README.md`/`CHANGELOG.md` read first; current `src/` re-derived afterwards. Prior audit material was treated as historical leads only.

- No `bun test`, full check chain, CLI invocation, fixed-seed probe, or live model provider was run. Dispatcher/schema runtime success is **not** claimed.

- Audit frame recorded in every artifact: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Severity counts

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

## Stage documents
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Locking price | Fully functional | [stage-2-locking-price.md](stage-2-locking-price.md) |
| 3 | Living with contracts | Fully functional | [stage-3-living-with-contracts.md](stage-3-living-with-contracts.md) |
| 4 | Collection | Fully functional | [stage-4-collection.md](stage-4-collection.md) |
| 5 | Options hedge | Partially functional | [stage-5-options-hedge.md](stage-5-options-hedge.md) |
| 6 | Plans and forecasts | Fully functional | [stage-6-plans-forecasts.md](stage-6-plans-forecasts.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V35-01 (Critical)** — Repeated settle_option re-releases margin and credits a short position (tools/registry/advanced-systems.ts#settleOptionTool:872-985; engine/options.ts#settleOptionPosition:390-405/#optionSettlementCashFlowCents:469-487)
- **V35-02 (Medium)** — Physical-grain hedge constraint is persona intent, not an enforced gate (tools/registry/advanced-systems.ts#openOptionTool:673-760; engine/options.ts#openOptionPosition:201)
- **V35-03 (Low)** — Market read tools cited under stale registry owners (observe.ts#observeToolEntries get_market_prices; market-channels.ts#marketChannelsToolEntries get_market_standing; advanced-systems.ts#advancedSystemsToolEntries get_options)

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — documents, symbols, evidence classes, limits and unresolved checks.
