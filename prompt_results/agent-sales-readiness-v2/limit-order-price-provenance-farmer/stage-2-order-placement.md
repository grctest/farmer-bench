# Stage 2 - Order placement

Does `place_limit_order` merely record intent and return a notice, with no cash?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Tool is registered once | `src/farmbench/tools/registry/markets.ts:339-397` | source-verified | Pass |
| Order is stored as a scheduled item | `markets.ts:373-383` | source-verified | Pass |
| No cash or inventory moves at placement | `markets.ts:384-394` (`cashEffectCents: 0`) | source-verified | Pass |
| Result states it fills at Night | `fillsAt: 'night_close'`, `fillSimulated: false` `markets.ts:390-392` | source-verified | Pass |
| Limit is stored as `amountCents` | `markets.ts:377` | source-verified | Pass |
| Bushel-only gate runs at placement | `markets.ts:360-372` | source-verified | Pass |
| Expiry day is validated | absent `markets.ts:373-383` | source-verified | Fail |
| A due year is recorded | absent (only `dueDay`) `markets.ts:373-383` | source-verified | Fail |

## Trace

- Public tool/schema: `place_limit_order` with `productId`/`crop`, `quantity`, `inventoryLotId`, `priceCents`, `expiresDay`.
- Handler: appends `{ kind: 'limit_order', dueDay, amountCents, productId?, quantity?, inventoryLotId? }` to `state.scheduled`.
- Engine mutation: `scheduled` only.
- Ledger: none.
- Fill: `settleLimitOrdersNight` at Night (stage 3).

## What works

Placement is honest: intent only, no cash, no inventory, and the response says when it will be evaluated. This is the correct design for a resting order.

## What is broken

1. `expiresDay` is not validated to 1..365 and `priceCents` defaults to 0, producing an order that can never fill but is still accepted.
2. No `dueYearIndex` is stored, so the due date is interpreted in the current year forever (stage 3).
3. There is no cancel action for a resting order.

## How to fix

Validate `expiresDay` and require a positive limit; store `dueYearIndex` (roll to next year when `expiresDay < today`); add `cancel_limit_order` that removes the scheduled item and returns a specific code.
