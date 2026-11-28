# Price-spike event farmer — audit index

**Overall verdict: Partially functional (source-verified).** A seeded `price_spike` event is rolled and wired into a bumped evening close that sales consume, and the ceiling permits a meaningful bump. But the persisted `spikeMultiplier` is never read back and the notice does not disclose that the close is event-overlaid. Economics: **not verifiable** — no runtime probe was authorized.

**Audit frame:** seed `1` (`--seed 1`) recorded, ruleset `standard`, opening `buildStartingState(catalog)` default opening, day 1 morning, horizon 365 days / 1460 phase ticks. No dispatcher probe, no `bun test`, no live provider. Runtime behavior is **not re-probed**.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Event rolling](stage-2-event-rolling.md)
- [Stage 3 — Event magnitude](stage-3-event-magnitude.md)
- [Stage 4 — Close update](stage-4-close-update.md)
- [Stage 5 — Market wiring](stage-5-market-wiring.md)
- [Stage 6 — Sale decision](stage-6-sale-decision.md)
- [Stage 7 — Caller-price rejection](stage-7-caller-price-rejection.md)
- [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top current findings

| ID | Severity | Finding |
|---|---|---|
| PS-01 | Medium | `spikeMultiplier` is written to `MarketState` but never read back; no active-event field for observation |
| PS-03 | Low | The spike close is rebuilt from `basePrices × multiplier`, overriding the stepped close, but the notice does not disclose the overlay |

## Now-fixed / stale suspicions resolved

- **Event→market wiring is live** — `createEventSystem` is pushed by `createStandardSystems` when `options.events` is supplied (`systems.ts:170-172`); `createMarketSystem:225-233` reads active spikes and `:264-276` writes bumped closes. The prompt's suspected missing-wiring seam is **stale/resolved** (PS-02). [source-verified]
- **`EVENT_MAGNITUDE_CEILING=1.5`** permits a meaningful bump, not a cosmetic cap (`events-breadth.ts:66,70`). [source-verified]
- **Active events surface in observation alerts** (`observe-views.ts:2745-2791`) with name/severity/expiry, though not the spike multiplier (PS-01). [source-verified]
- **Caller prices rejected** — sales use engine quotes (`markets-tool-sell-spot.ts:194,365-368`). [source-verified]

## Evidence labels

`source-verified` = current `src/`; `committed-artifact` = dated doc evidence; `runtime-probed` = none here; `historical` = stale report lead. No runtime-success claim is made.
