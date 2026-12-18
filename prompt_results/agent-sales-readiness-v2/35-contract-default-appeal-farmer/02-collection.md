# Stage 2 - Collection

Status: **BROKEN (unreachable at published constants)**. The collection settler works, but nothing
books a collection under the shipped default, so the stage is a shell.

## What the docs say

- `lat.md/marketing-channels.md` - `settleDueCollections` "collects receivables", with
  `BUYER_DEFAULT_HAIRCUT_PCT` pricing a permanent default loss "at the published
  `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` recovery rate", and
  `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` as the delay before the farm's collection attempt lands.

## What the code does (live path)

- `src/farmbench/engine/market-system.ts#createMarketSystem` calls
  `settleDueForwardContracts` on **every** phase (`market-system.ts:548`), before the
  night-only block.
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` calls
  `settleDueCollections` at `marketing-contracts.ts:1040`.
- `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` (`:323-371`) filters
  `kind === 'collection'` items that are due (evening only, `:327`), posts
  `cash` debit / `marketing` credit and emits `COLLECTION_RECEIVED`. It is amount-agnostic: it
  pays the booked amount and knows nothing about a default or a haircut.
- The only producer of `collection` items is the buyer-default cascade
  (`marketing-contracts.ts:940-967`), and it books one only when
  `recoverableCents = round(haircutCents * BUYER_DEFAULT_COLLECTION_RECOVERY_PCT) > 0`.
  `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:163`).

## Runtime evidence (seed 1)

- Probe `/tmp/opencode/probe-default-appeal.ts`: after the buyer-default settlement, notices are
  `[BUYER_DEFAULT, BUYER_DEFAULT_WRITE_OFF]` - no `COLLECTION_PENDING` and no scheduled
  collection exists. Cash lands at the payment day (day 2 evening), not 30 days later.
- Probe `/tmp/opencode/probe-default-appeal-2.ts`: a hand-booked collection item of 5,000c does
  settle (`cash delta 5000`, notice `COLLECTION_RECEIVED`) **only when a contract exists**.
  With `market.contracts` undefined, `settleDueForwardContracts` early-returns at
  `marketing-contracts.ts:837-839`, so the collection stays pending forever (`cash delta 0`,
  item retained, no notice).

## What works

- The settler itself is real: it posts cash and a balanced marketing credit, removes the item
  and emits a notice.

## What is broken or missing

- `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` has no observable effect at the published constants; the
  collection machinery is dead code unless the recovery share is recalibrated.
- `settleDueCollections` is nested inside a function that returns early when no contract array
  exists, so a collection could never settle in a contract-free state.

## Fix

- Either calibrate a positive `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` (and reconcile the 50%
  haircut with the documented permanent loss), or delete the delay/collection path and document
  the haircut as final.
- Move `settleDueCollections` into its own Night/evening pass (or call it before the
  `market.contracts === undefined` early return) so it does not depend on an unrelated seam.
