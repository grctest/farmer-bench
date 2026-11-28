# Cash-bid weight-advice farmer — audit index

**Overall verdict: Partially functional (source-verified).** `cashBidCents` and `weightClassAdvice` are live, seeded/genuine reads reachable through `manage_markets action=bid/weight`, and limit orders do settle at Night — but the bid/advice signal layer itself has no sale consumer, so no accepted signal becomes cash, a receivable or standing. Economics: **not verifiable** — no runtime probe was authorized.

**Audit frame:** seed `1` (`--seed 1`) recorded, ruleset `standard`, opening `buildStartingState(catalog)` default opening, day 1 morning, horizon 365 days / 1460 phase ticks. No dispatcher probe, no `bun test`, no live provider. Runtime behavior is **not re-probed**.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Bid generation](stage-2-bid-generation.md)
- [Stage 3 — Weight-class advice](stage-3-weight-class-advice.md)
- [Stage 4 — Signal interpretation](stage-4-signal-interpretation.md)
- [Stage 5 — Manage-markets route](stage-5-manage-markets-route.md)
- [Stage 6 — Intent versus settlement](stage-6-intent-versus-settlement.md)
- [Stage 7 — Caller-price rejection](stage-7-caller-price-rejection.md)
- [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top current findings

| ID | Severity | Finding |
|---|---|---|
| CB-01 | High | `cashBidCents`/`weightClassAdvice` are read-only helpers with no executable sale consumer — the signal layer is advisory-only by construction |
| CB-03 | Low | `manage_markets` bid seed falls back to literal `'farmbench'` outside dispatcher context |

## Now-fixed / stale suspicions resolved

- **`place_limit_order` DOES have a live executor** — `market-system.ts#settleLimitOrdersNight:1252-1399` is called at `:329`, fills at the engine close through the sale path with rejection/expiry notices. The prompt's intent-only suspicion is **stale/resolved** (CB-02). [source-verified]
- **Bid is a real seeded noisy quote** tied to the market close (`cashBidCents:137-152`); advice is per weight class, not a constant (`weightClassAdvice:155-167`). [source-verified]
- **Sale outlets use engine quotes** with caller-price rejection (`markets-tool-sell-spot.ts:194,365-368`). [source-verified]

## Evidence labels

`source-verified` = current `src/`; `committed-artifact` = dated doc evidence; `runtime-probed` = none here; `historical` = stale report lead. No runtime-success claim is made.
