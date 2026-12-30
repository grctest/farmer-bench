# 10. Resale, auction and NAV

## Verdict: Partially functional

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Cellar resale follows condition | PASS | `sell_structure` (`structures.ts:219`) uses `structureResaleValueAtCondition` (`machinery.ts:514` → `resaleValueAtCondition`, `:493`) which scales a stable full-condition basis by `condition/100`; `min` with `structureSaleBasisCents`. |
| Auction/sale price from source truth, not caller label | PASS | Price-like caller args (`priceCents`, `grossCents`, `marketValueCents`, `transportCents`) are ignored/reported; settlement via `auctionSettlement` (`machinery.ts:2218`, 3 % commission + transport). |
| `auctionRealisedGrossCents` live on a sell action | PARTIAL | Live for machines (`machinery-auction.ts:70`); structures sell through `structureResaleValueAtCondition` instead. Condition-driven truth is applied; only the specific symbol is not the structure path. **RC-12** |
| Storm-damaged/failed cellar sells for less | PASS | `applyStructureConditionWrite` reconciles `resaleValueCents` on every damage write; sale uses the same basis. Condition-0 → zero quote. |
| Asset removed from inventory on disposal | PASS | `structures` array filtered at index; linked infrastructure/perennial/processing seams cleared; `structureInUse` refuses occupied/linked structures. |
| Cash/NAV post once | PASS (with RC-07 caveat) | `postLedgerEntry` in `sell_structure`; NAV `structures` bucket from `state.structures` (`scoring.ts:884-890`), inventory bucket from `lot.valueCents` (`scoring.ts:852-857`), receivables from ledger. No double count. Without `costBasisCents` the `structures` account is not credited on sale (**RC-07**). |
| `scoreFarmRun` counts structure + stored cwt + receivable | PASS | `structures` bucket, `inventory` (stored lots at `valueCents`), `receivables` buckets all in `assembleNav` (`scoring.ts`). |

## Complete trace

- Public tool: `sell_structure` (`structures.ts:219`, domain `machinery`, M/A/E).
- Gate order: exists → `structureInUse` (includes root lot occupancy, `structures.ts:105-125`) → `lienSaleGuard` → basis ceiling → `auctionSettlement`.
- Engine write: remove structure entry; ledger entries cash debit, structures credit (only if booked basis), other_income credit for gain or losses debit.
- NAV: `scoring.ts#collectRawSums`/`assembleNav`.
- Invariants: `invariants.ts#assertStructures`.
- Observation: `get_storage_status` publishes `condition` and `stormDamagePct`; no resale quote in the storage slice (NAV tool does).

## Findings

- **RC-07** (Medium) — missing `costBasisCents` makes sale proceeds all gain.
- **RC-12** (Low) — `auctionRealisedGrossCents` not on the structure sale path.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: condition-driven sale and NAV live; accounting basis gap
