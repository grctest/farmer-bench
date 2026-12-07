# Stage 4 — Dust-fire loss

Do `BIN_DUST_FIRE_LOSS_THRESHOLD` / `BIN_DUST_FIRE_LOSS_SHARE` actually destroy or smoke-damage grain?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | threshold and share are read by the entry path |
| Reachable | Yes | `bin_entry` / `manage_storage` on an allowed high-risk lot |
| Executed | Yes | `recordBinEntry` applies the consequence (`src/farmbench/engine/bin-entry.ts:344-393`) |
| Effective | Yes | 10% value loss, 2% quantity loss, grade `smoke_damaged`, ledger entry |
| Observable | Yes | `BIN_DUST_FIRE_LOSS` notice (`bin-entry.ts:378-391`) |
| Settled/durable | Yes | `losses` debit / `inventory` credit (`:356-364`); inventory updated (`:365-377`) |
| Repeatable/economical | Yes | each qualifying entry |

## Trace

- Constants: `BIN_DUST_FIRE_LOSS_THRESHOLD = 60`, `BIN_DUST_FIRE_LOSS_SHARE = 0.1`
  (`bin-entry.ts:141-146`); private quantity share 0.02 (`:148`).
- Consequence fires only when the entry is allowed and risk > threshold (`:344-347`).
- Seeded Night path: `applyStorageExplosion` draws on the `events` stream and destroys a bounded share
  of every resident lot when dust load is at refusal (`src/farmbench/engine/infrastructure-assets.ts:2177-2260`),
  invoked from the Night infrastructure pass (`:3277-3287`), plus `applyStorageCombustionNight`
  (`:3288-3291`).

## What works

A dust/fire event is not advisory: it posts a real ledger loss, cuts lot quantity, overwrites grade and
emits a notice. There is also a seeded Night explosion path.

## What is broken or missing

The 2% quantity loss reduces `lot.quantity` but the ledger only records the 10% `valueCents` loss
(`bin-entry.ts:350-364`), so the unit value of the remaining grain rises and the inventory account is
not credited for the destroyed bushels. See F-51-L1.

## Fix

Value the destroyed quantity at the lot's unit price and include it in `lossCents` (or post a separate
inventory write-down) so the ledger reconciliation matches the physical reduction.

## Source symbols

`src/farmbench/engine/bin-entry.ts#recordBinEntry`,
`src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion`. Evidence class: source-verified.
