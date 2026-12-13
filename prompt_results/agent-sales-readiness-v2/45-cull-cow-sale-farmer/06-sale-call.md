# Stage 6 - Sale call

Call `sellLivestock` through the dispatcher; confirm the engine-derived quote is
authoritative and a caller-supplied price is rejected.

## What works

- `sellLivestock` is the handler for `manage_livestock action=sell`
  (`src/farmbench/tools/livestock/registry-livestock.ts:3591-3598`), reached
  through the registered `manage_livestock` tool
  (`src/farmbench/tools/livestock/livestock.ts:92`) and documented as `sell`
  (`:99-105`).
- There is no counterparty requirement: `counterpartyId` is optional and only
  recorded on the movement (`registry-livestock.ts:2940-2955`).
- Caller prices are ignored and echoed: `priceCentsPerHead` and
  `priceCentsPerKg` (`:2728-2745`, `:2995-3000`), as are caller
  `commissionBps`/`shrinkPct` (`:2820-2836`).
- The settled price is engine-derived (`:2768-2810`), and the response marks
  `priceSource: 'cull-value-default'`.

## What is broken or missing

- **`counterpartyId` is accepted but does not affect standing.** The buyer
  standing authority is the fixed `'livestock_buyer'`
  (`registry-livestock.ts:2815-2820`, `:2948-2955`), so naming a counterparty
  is cosmetic for price and reputation.
- **`cullClass`/`monthsLate` caller values can only worsen the quote**
  (`:2758-2775`); that is safe, but the rejection is reported only as
  `rejectedCullArgs`, not as a reason.
- **A zero price is allowed through validation** (`priceCentsPerHead >= 0`,
  `:2795-2800`), so an unknown species could sell for zero with no minimum
  guard (the later `netRevenueCents < 0` check does not catch zero).

## How to fix

1. Resolve standing from the named counterparty (or drop the argument).
2. Return per-argument rejection reasons.
3. Refuse a non-positive settlement price unless explicitly accepted.
