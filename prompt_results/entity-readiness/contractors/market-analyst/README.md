# Market analyst (`market_analyst`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-23-market-analyst.md`
Evidence base: **source-verified** only; no runtime probe, no test suite, no live provider. Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. Not executed.

## Overall verdict

**Partially functional (technical).** The analyst is a real, grounded provider: its published row (0.60 accuracy, 0.10 bias, 50,000c fee, 1-day lag, 0.25 owner-hours, no seller conflict), paid advice with day/topic idempotency, a persisted pending request delivered by the Night pass, and one settlement consumer (a fresh `price` signal can move a `sell_spot` quote inside a 1% cap). The material gap is MA-01: basis, HTA, options, supply-shock and buyer-reputation signals cannot change any settlement. The basis/HTA decision helpers are exported with no caller, and only the `price` topic produces a non-unit price multiplier.

**Economic result: not established.** The 50,000c fee against the value of a correctly timed sale was not measured; no fixed-seed run was performed.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, service ID, discovery | Functional | `PUBLISHED_ADVICE_SOURCES` analyst row (`info-network.ts:116-124`); `get_advice` once; no-conflict flag |
| 2 | Does vs records | Partially functional | price signal moves `sell_spot` (`markets-tool-sell-spot.ts:695-712`); other topics do not (MA-01) |
| 3 | Best time to engage | Functional | 1-day lag + 3-day freshness; stale refs refused |
| 4 | Worst time and lag consequences | Functional | no backdating; bounded multiplier; low-accuracy noise |
| 5 | Booking, lead time, capacity | Functional | dedupe by request key; owner hours charged; no capacity limit |
| 6 | Pricing and reputation | Functional | 50,000c fixed from the source; buyer guidance does not override channel price |
| 7 | Service quality and gates | Partially functional | accuracy/bias applied; HTA/basis/options rails unwired (MA-01) |
| 8 | Cancellation, penalties, failure | Functional | specific codes; no fee without a staged request; no cash mint |
| 9 | Interactions | Functional | advice touches info network, cash and wellbeing only |
| 10 | Settlement, ledger, NAV | Functional | fee posts once; delivered signal persisted; scoring sees cash |
| 11 | Standing and reputation | Functional (neutral, documented) | `standingEffect: 'none'`; buyer guidance reads real bands |
| 12 | Profit and repeatability | Not established | no fixed-seed run |
| 13 | Invariants and durability | Functional | pending/delivered signals bounded and persisted; invariants pass in source |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| MA-01 | High | Basis/HTA/options/supply-shock/buyer-reputation advice cannot change any settlement |
| MA-02 | Low | The tool description advertises basis/HTA contract-rail consumption that does not exist |
| MA-03 | Low | The fee is charged at request time with no refund if the delivered signal is unusable |
| MA-04 | Low | Advice is standing-neutral; the buyer-reputation topic only reports a band |

Full detail: `findings-and-fixes.md`.

## Evidence legend

- **source-verified** - read from current source in this workspace.
- **committed-artifact** - a checked-in document or baseline, not current behaviour by itself.
- **runtime-probed** - an authorized dispatcher run; **none in this audit**.
- **historical** - an older report or prompt premise; used only as a pointer.

## Files

`README.md` (index), `stage-01-identity-discovery.md` ... `stage-13-invariants-durability.md`, `findings-and-fixes.md`, `verification.md`.
