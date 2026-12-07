# Stage 6 - Roll and carry

Can the agent roll from a near to a deferred contract and realize a different price?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Roll tool is registered | `roll_futures` `src/farmbench/tools/registry/advanced-systems.ts:1186-1330` | source-verified | Pass |
| Roll validates the delivery day | `advanced-systems.ts:1210-1221` | source-verified | Pass |
| Roll closes near at the mark | `advanced-systems.ts:1226-1231` | source-verified | Pass |
| Roll opens deferred at the quote | `advanced-systems.ts:1232-1239` | source-verified | Pass |
| Roll reports the captured spread | `advanced-systems.ts:1253-1255`, `:1322-1329` | source-verified | Pass |
| Roll inherits the entry/mark mismatch | stages 2 and 4 formulas | source-derived | Fail |

## Trace

- Public tool: `roll_futures` (`domain: markets`, phase `*`).
- Handler: closes the old position through `futuresSettlementEntries(position.marginCents, pnlCents)`, then debits new margin (`advanced-systems.ts:1273-1289`).
- Persisted state: replaces the old id with the rolled position, new expiry, entry and margin (`:1290-1319`).
- Cash check: requires cash only when new margin exceeds released margin plus P&L (`:1262-1272`).

## What works

A real roll exists and both legs are engine-priced; the agent can move a position along the curve.

## What is broken

The captured `spreadCents` is computed from the same inconsistent pair (`entryPriceCents - exitPriceCents`), so it contains the phantom gap from stage 4 rather than a fair roll yield. The new position is stamped `markCents: entryPriceCents` and `unrealizedCents: 0` (`:1298-1299`), which masks the gap until the next mark.

## How to fix

After fixing the mark authority, compute the roll yield as the difference of the two quotes (`futuresQuoteCents` at the new and old delivery days) and leave the new position's mark to the next Night.

Positive regression: rolling a short to a deferred contango contract reports the true quote difference. Negative regression: rolling to the same delivery day reports zero.
