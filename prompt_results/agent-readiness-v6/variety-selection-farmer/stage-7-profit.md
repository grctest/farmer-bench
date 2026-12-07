# Stage 7 -- Profit

Reconcile seed premium, deposit/refund, refusal/short fill, establishment, class/stone/
compaction effects, yield, grade and market settlement; repeat an order-to-harvest path and
cross a year boundary.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | settlement tools registered |
| Reachable | pass | market/sale paths |
| Executed | pass | ledger + NAV callers exist |
| Effective | not verified | no run to observe realised margin |
| Observable/recoverable | pass | price/offer readouts |
| Settled/durable | pass (source) | `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), `computeNav` (`src/farmbench/engine/scoring.ts`) |
| Repeatable/economical | **not verifiable** | requires a 365-day run |

## Trace

- Seed premium: `varietySeedCostCentsPerAcre` (`src/farmbench/catalog/varieties.ts:142`).
- Deposit: `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts:314`).
- Settlement: `postLedgerEntry`, `computeNav`.
- Market: `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1717`).
- Source symbol: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: **source-verified** for wiring; economic result is **not verified**.

## Result

Technical support for a repeatable cycle is present at the source level. Economic viability
is **not established**: a source-only audit cannot prove a dispatcher path succeeds, and one
seed or the generic reference year would not establish persona profitability. Marked
Not verifiable pending an authorized fixed-seed run.
