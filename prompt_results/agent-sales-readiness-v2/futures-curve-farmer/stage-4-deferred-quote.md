# Stage 4 - Deferred quote

Is there any term-structure or carry calculation, or is every contract the same
spot number?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Term structure | seasonal ratio + carry | `src/farmbench/engine/markets.ts:728-740` |
| Carry slope | 0.6 bps/day | `src/farmbench/engine/markets.ts:137` |
| Seasonal factor | ±premium/discount pulses around peak days | `src/farmbench/engine/markets.ts:547-572` |
| Curve rows | per-delivery-day quotes | `src/farmbench/tools/registry/quotes.ts:185-195` |
| Mark parity | mark equals spot on the expiry day | `src/farmbench/engine/markets.ts:760-772` |
| Legacy constant | `FUTURES_CONVERGENCE_DAYS` kept only for compatibility | `src/farmbench/engine/markets.ts:142-152` |

## Trace

For a fixed spot, the deferred quote changes with `deliveryDay` through both
components: the seasonal ratio can make a harvest-window contract cheaper and a
pre-harvest contract dearer, and carry adds 0.6 bps per day. At expiry the
remaining days are zero and the mark falls back to spot, so the contract
converges.

## What works

- Near and deferred contracts are distinct prices with a published formula.
- Same-instant round trip is flat because entry and mark share the authority.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
