# Value-added + direct-marketing farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is mostly wired: line/batch schemas, raw-lot consumption, integer kg quantities, labour/energy charges, daily capacity, one-time Night spoilage, chain audit and multiple sale outlets all reach live handlers. The main defect is sale-gate parity: the specialty outlet does not reject a spoiled `processed_*` lot, and the shared `finishedGoodSaleGate` itself has no spoilage clause, so spoilage enforcement exists only as duplicated checks in two handlers. Economic viability is not verifiable from source alone; no fixed-seed season was run.

## Scope

Grow or buy raw lots, run wash/pack/cooling and processing lines, manage shelf life, and sell finished goods through direct/CSA/food-hub and specialty channels over one 365-day horizon. Broad-acre grain, deep livestock and land expansion are out of scope.

## Method and evidence

- Source-only audit of current `src/farmbench`, non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/NAV → invariants.
- No seed/ruleset/opening/horizon committed; no `bun test`, check chain, CLI, dispatcher probe or live model. Runtime behaviour is **not re-probed**.
- Evidence labels: **source-verified**, **committed-artifact** (design docs), **historical** (prior audits, not authority). No runtime-probed claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Raw supply | Fully supported by source | [stage-2-raw-supply.md](stage-2-raw-supply.md) |
| 3 | Capital | Fully supported by source | [stage-3-capital.md](stage-3-capital.md) |
| 4 | Processing | Fully supported by source | [stage-4-processing.md](stage-4-processing.md) |
| 5 | Shelf life | Partially functional | [stage-5-shelf-life.md](stage-5-shelf-life.md) |
| 6 | Marketing | Partially functional | [stage-6-marketing.md](stage-6-marketing.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **F10-01 (High)** — `src/farmbench/tools/registry/markets-specialty.ts` sells `processed_*` lots after only `finishedGoodSaleGate` (traceability/withdrawal) and never checks `batch.spoiled`; `markets.ts:145-148` and `market-channels.ts:661-664` do check it, so a spoiled finished good can bypass the specialty sale gate.
2. **F10-02 (Medium)** — `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` has no spoilage clause, so every caller must duplicate the check; `engine/market-system.ts:1180` also calls the gate without a spoilage check.
3. **F10-03 (Low)** — `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` emits a spoilage notice only after a batch has spoiled, with no pre-expiry deadline and no `enablingTool`, so the shelf-life window is not actionable in advance.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
