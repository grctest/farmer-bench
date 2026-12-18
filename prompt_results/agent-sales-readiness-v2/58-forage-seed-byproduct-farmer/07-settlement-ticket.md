# Stage 7 — Settlement ticket

Question: trace cash/receivable posting for hay and confirm no phantom seed/byproduct
revenue.

## What works

- **Hay:** `sell_forage` settles through `sellSpotLot` with `receivableMode = 'cash'`
  (`src/farmbench/tools/registry/markets.ts:869-884`); the tool response carries
  `revenueCents` and `priceCentsPerKg` from the settlement, and the ledger receives the
  cash posting inside `sellSpotLot` (see `lat.md/marketing-channels.md#Unit-aware crop sale routing`).
  The committed scenario at `docs/reference/scripted-year-baseline.json:331` exercises a
  100 kg hay sale through this path.
- **Straw/manure:** `sell_bulk_lot` posts a balanced entry, cash debit and `other_income`
  credit for the catalog-derived revenue (`src/farmbench/tools/registry/manure.ts:128-160`),
  and removes the matching inventory value (`:117-127`).
- **Seed:** no sale path exists (stage 5), so there is no seed revenue posting to leak; the
  10% deposit is a cost inside the order, not a receivable.

## Gaps

- The straw once-key (`market-sale-paths.ts:249-257`, `:642`) is never stamped, so the
  ticket cannot distinguish straw income already posted from fresh income (stage 6).
- The hay sale posts to `cash` only; there is no receivable option for forage, unlike
  grain contracts. That is a design choice, not an inconsistency, but it means a hay
  seller cannot use the deferred-payment machinery at all.

## Fix

- Arm or remove the straw once-key (stage 6 fix).

Evidence: source-verified (`markets.ts`, `manure.ts`, `market-sale-paths.ts`);
committed-artifact (`scripted-year-baseline.json`).
