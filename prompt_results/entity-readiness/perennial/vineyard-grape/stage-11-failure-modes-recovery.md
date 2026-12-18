# Stage 11 — Failure modes and recovery

Result: **partially functional** (source-verified). Rejections are specific and
non-destructive at the engine boundary, but several omit recovery metadata and a
liened refused lot can still be destroyed through donation.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | All failure paths return a `PerennialResult`/tool result with a code; no hidden throw on the mapped cases. | source-verified |
| Reachable | Each guard is evaluated before any ledger/lot/state write. | source-verified |
| Executed | Pure functional returns: rejected calls hand back the original `state`. | source-verified (dispatcher not probed) |
| Effective | No failed action mints a lot, posts cash or mutates inventory. | source-verified |
| Observable | Codes: `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `FIELD_OCCUPIED`, `INSUFFICIENT_FUNDS`, `OWNER_HOURS_EXCEEDED`, `VALIDATION_ERROR`, `ALREADY_HARVESTED`, `NOT_BEARING`, `DUPLICATE_LOT`, `NO_SUCH_LOT`, `INSTANT_SALE_ONLY`, `FLOWER_BUNCH_ONLY`, `QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `INVALID_SALE`, `UNKNOWN_STRUCTURE`. | source-verified |
| Settled/durable | Rejected paths do not touch ledger, inventory, structures or history. | source-verified |
| Repeatable | Retry after the enabling condition changes succeeds; repeated calls remain guarded. | source-verified |

## Complete trace

| Failure | Guard symbol | Rejection | Recovery |
|---|---|---|---|
| Non-empty field | `establishBlock:424-434` | `FIELD_OCCUPIED` | `remove_perennial_block` / harvest the stand; tool data names the blocker. |
| Insufficient cash (establish/prune/thin) | `establishBlock:435-438`, `pruneBlock:536-542`, `thinFruit:588-594` | `INSUFFICIENT_FUNDS` | earn/borrow cash; no posting occurred. |
| Out-of-window prune/thin | `pruneBlock:524-526`, `thinFruit:582-584` via `inWindow` | `PRECONDITION_FAILED` + `careWindowData` expected window / next open | advance with `end_day`; see PG-04 for a misleading `nextTool`. |
| Repeated work in one year | `lastPruneSeasonStartYear` `:533-535`; `lastThinYearIndex` `:585-587`; `lastPerennialHarvestYearIndex` `:977-979` | `PRECONDITION_FAILED` / `ALREADY_HARVESTED` | next season; no second charge. |
| NOT_BEARING harvest | `harvestBlock:980-987` | `NOT_BEARING` (bare; PG-13) | advance clock; `perennialBlockView` reports `yearsToBearing`. |
| Low grade | `harvestBlock:1017-1024` grades `sample` below 0.7; `sellPerennialFruitLot:1179-1181` | `QUALITY_REFUSED` | `disposePerennialFruitLot` at 2,500¢; PG-02 for pledged lots via donation. |
| Lien-blocked sale | `sellPerennialFruitLot:1182-1185`, `removeBlock:1353-1368` via `lienSaleGuard` | `SALE_REQUIRES_LIEN_RELEASE` | `pay_off_lien` → `release_lien`; enabling tool dropped from sale result (PG-14). |
| Stale structure after removal | `removeBlock:1344-1350` | `UNKNOWN_STRUCTURE` with `structureId` | restore state; establishment does **not** guard against a stale structure (PG-12). |

- **No mint on failure.** Every engine failure returns before `postLedgerEntry`
  or the `FRUIT-` lot append (source-verified).
- **Idempotency.** Lot id `FRUIT-<field>-<year>`, field harvest stamp, one ledger
  posting per work action, `consumeInventoryQuantity` for sale/disposal.

## Regressions

- Positive (not run): after `pay_off_lien` + `release_lien`, a pledged FRUIT lot
  sells once at book value; after a window reopens, a previously refused prune
  succeeds and charges once.
- Negative (not run): each mapped failure leaves state unchanged; after the
  fixes, a pledged sample lot cannot be destroyed by `donate`, and a stale
  structure cannot produce a duplicate id on re-establishment.
