# Futures margin and liquidation — agent-readiness audit

Lens: initial and maintenance margin, mark-to-market P&L and forced liquidation
must post balanced cash. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Opening posts 8% margin plus a fee, the nightly
mark is a state-only posting, and close/expiry/liquidation all settle through
one balanced helper. The gaps: a margin call cured by a price recovery is never
cleared, so a later dip liquidates immediately without a fresh cure window; and
the persisted `marginFloorCents` is undeclared on `FuturesPosition`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Futures tools and margin book are readable. |
| 2 | Position shape | [02-position-shape.md](02-position-shape.md) | FuturesPosition carries qty, entry, margin, mark, call fields. |
| 3 | Initial margin | [03-initial-margin.md](03-initial-margin.md) | 8% of notional debits margin and credits cash. |
| 4 | Mark-to-market | [04-mark-to-market.md](04-mark-to-market.md) | Nightly mark is state-only; P&L posts at close/expiry. |
| 5 | Maintenance | [05-maintenance.md](05-maintenance.md) | Call after breach; forced close 3 days later. |
| 6 | Cash balance | [06-cash-balance.md](06-cash-balance.md) | `futuresSettlementEntries` always balances. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Entry/mark/exit are engine quotes. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash settlement; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
