# Collection

## Scope

Does `settleDueCollections` post a reduced receipt when a buyer defaults?

## What the design says

- [[lat.md/marketing-channels]] — `settleDueCollections` collects receivables, with `BUYER_DEFAULT_HAIRCUT_PCT` pricing a permanent default loss at `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` recovery.
- [[lat.md/finance#Ledger]] — every cash movement is a double-entry posting.

## Source truth

- `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` (line 352) runs only in the `evening` phase and only over `state.scheduled` rows with `kind === 'collection'`. It posts the **full** `amountCents` to `cash` (debit) / `marketing` (credit) and emits `COLLECTION_RECEIVED`. It never consults `BUYER_DEFAULT_HAIRCUT_PCT` and never reduces the amount.
- The haircut lives one level up, in `settleDueForwardContracts` (`marketing-contracts.ts:1013-1025`): `haircutCents = Math.round(receivableCents * BUYER_DEFAULT_HAIRCUT_PCT)`, `paidCents = receivableCents - haircutCents`, then a neutral debit to `marketing` closes the receivable. This posts the reduced receipt without `settleDueCollections` ever running.
- The only writer of a `collection` row is the same default branch (`marketing-contracts.ts:1087-1104`), and it is gated on `recoverableCents = Math.round(haircutCents * BUYER_DEFAULT_COLLECTION_RECOVERY_PCT) > 0`. Because `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (line 171), `recoverableCents` is always 0 and `collectionBooking` is always `[]`.
- Live-caller chain: `settleDueCollections` ← `settleDueForwardContracts` (`marketing-contracts.ts:1182`) ← `settleDueForwardContracts` called every tick from `createMarketSystem` (`src/farmbench/engine/market-system.ts:569`) ← `createMarketSystem` registered in `src/farmbench/engine/systems.ts:278`.

## Probe evidence (`--seed 1`)

- Probe `D1` (injected `buyer_default` marker, payment day 20 evening): `scheduledCollections: []`, `notices: ["BUYER_DEFAULT","BUYER_DEFAULT_WRITE_OFF"]`, `cashDelta: 23000` of `46000`. The reduced receipt is posted by `settleDueForwardContracts`, not by a collection row.
- Pre-existing probe `probes/probe-default-appeal-2.ts`: a manually injected `collection` row pays when a contracts array exists (`cash delta 5000`) and is silently stranded when `state.market.contracts === undefined` (`cash delta 0`, row left in `scheduled`).
- 365-day walk (`C1`): no `collection` row is ever created.

## Findings

### F-07 (Medium) — the collection/delay path is dead because recovery is 0

`BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` is published as 0 (`marketing-contracts.ts:171`), so the default branch computes `recoverableCents = 0`, `collectionBooking = []`, and the 30-day `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` window is never used. `settleDueCollections` therefore has no live input from the default path and is only reachable through manually injected `collection` rows. A second seam: `settleDueForwardContracts` early-returns when `state.market?.contracts === undefined` (`marketing-contracts.ts:978`), so even a scheduled `collection` row is never settled in a state without a contracts array.

**Fix:** either (a) calibrate a non-zero `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` (and lower `BUYER_DEFAULT_HAIRCUT_PCT` to keep the total loss at 50%) so the 30-day collection and `settleDueCollections` are a live path, or (b) remove the collection-booking branch and document that the default loss is permanent and immediate. Also move `settleDueCollections` ahead of the `state.market?.contracts === undefined` early-return so scheduled receipts always settle.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **no** — `settleDueCollections` does not itself apply a default haircut, and the collection row it would consume is never created (`recovery = 0`); the default haircut is applied in `settleDueForwardContracts` instead.
