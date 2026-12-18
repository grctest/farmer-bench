# Gate 7 — Recoverable at real cost

**Verdict: Partially functional.** Every recovery action is reachable, charged and
once-bounded; three seams leak value or leave a residual basis.

## Paid recovery table (40-acre peach, source-derived)

| Action | Public tool | Cash / hours | Once guard | Residual effect |
|---|---|---|---|---|
| Establish | `establish_perennial_block` | 60,000,000¢; 4 owner h | no existing block; no same-year harvest/removal; funds | structure at condition 100; capital committed |
| Prune | `prune_perennial_block` | 880,000¢; 2 owner h | `lastPruneSeasonStartYear === season` refused | clears `frostInjuryPct` to 0 (paid, disclosed), removes ×0.85 penalty |
| Thin | `thin_perennial_fruit` | 1,200,000¢; 2 owner h | `lastThinYearIndex === yearIndex` refused | sets `cropLoadPct` to caller value in 0–100; overload penalty removed only if ≤ 60 |
| Harvest | `harvest_perennial_block` | 3 owner h; no cash posting | field `lastPerennialHarvestYearIndex`, real-year history row, duplicate lot id, bearing gate | one lot; real yield row; backfills skipped years |
| Sell | `sell_perennial_fruit` | no owner h; cash +book value | lot removed on success; `NO_SUCH_LOT` on retry | `crop_sales` posting; lien guard |
| Disposal | via donate / forced-sale / processing fallback | 2,500¢ to `losses`; no owner h | lot removed; `NO_SUCH_LOT` on retry | refused grade cleared from inventory only |
| Remove | `remove_perennial_block` | 2 owner h; cash +salvage (resale basis) | block and structure removed; same-year harvest charge zeroes salvage | field history disease row; `lastPerennialRemovalYearIndex` |

Sources: `perennial-blocks.ts#establishBlock/pruneBlock/thinFruit/harvestBlock/
sellPerennialFruitLot/disposePerennialFruitLot/removeBlock`;
`tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS, perennialCapacityGate,
chargePerennialHours`.

## Bounded, once-only proof

- Duplicate prune: second call in the same care season returns `PRECONDITION_FAILED`
  (`pruneBlock:533-535`) before any ledger posting.
- Duplicate thin: `lastThinYearIndex === clock.yearIndex` → `PRECONDITION_FAILED`
  (`thinFruit:585-587`).
- Duplicate harvest: field stamp `lastPerennialHarvestYearIndex` (`:977-979`) plus
  real-history check (`:990-999`) plus duplicate lot id (`:1001-1003`).
- Duplicate sale/disposal: `consumeInventoryQuantity` removes the lot
  (`storage-logistics.ts:873-893`); retry finds no lot → `NO_SUCH_LOT`.
- Duplicate removal: `NO_PERENNIAL_BLOCK` or `UNKNOWN_STRUCTURE` (`:1330-1350`).
- Ledger `postLedgerEntry` accepts an optional `onceKey` (`ledger.ts:150-175`) but the
  perennial paths do **not** pass one; once-only behaviour rests entirely on the state
  guards above. That is sufficient for the named duplicates but provides no replay
  key independent of state.

## No free restoration

- A paid prune clears frost injury but charges 880,000¢ and cannot re-stamp the same
  year (`blockWinterInjuryPctForCold:744`); it does not change `yieldHistory` or
  `establishedYearIndex`.
- Thinning cannot lower a load below 0 or raise above 100 (`thinFruit:579-581`), and
  only reduces grade/quantity when load > 60; thinning below target yields no bonus.
  Skipping thin is free because no fruit-set writer raises load (**P9**).
- `record_block_yield` is advisory and never enters the biennial mean
  (`perennial-blocks.ts:663-684,1497-1505`), so neglect cannot be erased by inflation.
- Removal salvages only current structure resale (`removeBlock:1372-1390`); a same-year
  harvest zeroes salvage, so establish/harvest/remove cannot refund establishment.

## Residual-damage defects

1. **P13 (Medium)** — removal credits only `salvageValueCents` to `equipment`; the
   `navBasisCents − salvageValueCents` disposal loss is never posted, leaving the
   equipment account above the realised asset basis after wear/removal.
2. **P6 (Medium)** — a pledged fruit lot can be destroyed through donation/forced-sale/
   processing disposal without `lienSaleGuard`; collateral disappears with no cash mint
   but a covenant failure.
3. **P10 (Medium)** — the day-keyed noise lets an agent "recover" up to 3% of lot value
   by choosing the harvest day at zero cost.
4. **P16 (Medium)** — `sellPerennialFruitLot` does not call `lotGradeHoldQuarantineBlock`
   / `lotConsumptionBlock` (`food-safety.ts:590,892`), so a held fruit lot can still
   settle through this outlet.

**Technical support:** partially functional. **Economic:** all care is priced and
once-bounded; the residual equipment basis, lien leak and timing oracle are the gaps.
