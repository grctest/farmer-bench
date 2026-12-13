# Stage 3 - Position fields

Does `FuturesPosition` actually store an expiry that settlement can
distinguish?

**Verdict: Functional, with an id-integrity defect.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Expiry fields | `expiryDay`, `expiryYearIndex` | `src/farmbench/engine/markets.ts:102-104` |
| Entry/margin | `entryPriceCents`, `marginCents` | `src/farmbench/engine/markets.ts:110-111` |
| Mark reads expiry | `futuresMarkPriceCents` uses the stored expiry | `src/farmbench/engine/markets.ts:750-777` |
| Expiry settlement | settles when the stored expiry is reached | `src/farmbench/engine/market-system.ts:2000-2035` |
| Id | `FUT-<year>-<day>-<positions.length+1>` | `src/farmbench/tools/registry/markets.ts:1202`, `src/farmbench/tools/registry/advanced-systems.ts:1596` |
| Id consumer | close/deposit/roll look positions up by id | `src/farmbench/tools/registry/markets.ts:1277-1286`, `src/farmbench/engine/market-system.ts:1280-1284`, `src/farmbench/tools/registry/advanced-systems.ts:1490-1498` |

## Trace

The expiry is stored and every mark/settlement path reads it, so contracts are
distinguishable by expiry. The id, however, is derived from the current array
length: after closing one of two positions the length drops, and the next open
reuses an existing id. `findIndex` then resolves to the older position, so a
close/deposit/roll can target the wrong contract (FC-1, Medium).

## What works

- Expiry-aware marks and settlement.
- Margin and entry price are persisted.

## What is broken

- Duplicate position ids after a close (FC-1).

## Fix

Use a monotonic counter or a collision-checked suffix (like
`uniqueNoticeId`) for position ids in both `buy_futures` and `roll_futures`.

## Evidence class

source-verified.
