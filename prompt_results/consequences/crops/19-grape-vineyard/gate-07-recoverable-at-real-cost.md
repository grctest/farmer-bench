# Gate 7 — Recoverable at real cost

**Verdict: Pass (with structure-repair gap).** Every damage path has a reachable paid recovery or exit, bounded once, with residual damage preserved; the one exception is structure wear, which has no repair path. Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block` (all `M/A/E`, field or lot required) |
| Registration / availability predicate | phase `M/A/E`; `perennialCapacityGate` (owner hours, 12/day); `INSUFFICIENT_FUNDS` check in each engine function; window and once-per-season/year guards |
| Handler | registry lines 244, 301, 363, 452, 535 |
| Engine mutation | `pruneBlock` (511) / `thinFruit` (565) → `applyBlockWork` (611); `harvestBlock` (961); `sellPerennialFruitLot` (1124); `removeBlock` (1324) |
| Scheduler / Night caller | none for the recovery actions (agent-initiated); structure wear and winter injury are the Night-side damage writers |
| Persisted state | `lastPruneSeasonStartYear`, `lastThinYearIndex`, `frostInjuryPct = 0`, `yieldHistory`, lot removal, block removed + `fieldHistory` |
| Observation / alert | `perennial:frost` → `prune_perennial_block`; `perennial:prune`/`thin`; `perennial:harvest`; recovery results report `costCents`, `expectedWindow`, `windowOpen` |
| Recovery action | see table |
| Buyer / disposal gate | `sell_perennial_fruit`, `disposePerennialFruitLot` (refused), `remove_perennial_block` (salvage) |
| Ledger / NAV settlement | `labor`/cash for care; cash/`crop_sales` for sale; `losses`/cash for disposal; cash/`equipment` for removal |
| Evidence | source-verified |

## Paid recovery options

| Damage | Recovery | Exact cost | Bounded once? | Residual damage |
|---|---|---|---|---|
| Missed dormant prune | `prune_perennial_block` in days 345–60 | `round(acres × 28,000)` (40 ac = 1,120,000¢) | yes — `lastPruneSeasonStartYear` guard | the missed season's ×0.85 was already realised at the last harvest; the next harvest sees only the new season |
| Overload (`cropLoadPct > 70`) | `thin_perennial_fruit` in days 110–170 | `round(acres × 26,000)` (40 ac = 1,040,000¢) | yes — `lastThinYearIndex` guard | the load already applied to the previous harvest is gone; a load above 70 cannot be reset after day 170 |
| Frost injury (`frostInjuryPct`) | `prune_perennial_block` in the next dormant window | prune cost | yes — the prune clears `frostInjuryPct` to 0 and stamps `lastFrostInjuryYearIndex` | the injured season's harvest was already reduced; no cash is refunded |
| Low-grade fruit lot | `dispose_perennial_fruit_lot` (or refused outlet) | 2,500¢ flat, no revenue | yes — lot consumed | value lost; no NAV credit |
| Unsold saleable fruit lot | `sell_perennial_fruit` | no fee | yes — `consumeInventoryQuantity` removes the lot | none beyond the 0.85 inventory haircut vs book |
| Capital exit (any age) | `remove_perennial_block` | 2 owner hours; salvage = `structure.resaleValueCents` | yes — block + structure removed; retry returns `NO_PERENNIAL_BLOCK` | loses the `navBasisCents − salvageValueCents` haircut and the `equipment` residual (F7 in the prior audit still open) |
| Disease pressure | `remove_perennial_block` then re-establish | removal + a new establishment cost | yes — one removal per field-year (`lastPerennialRemovalYearIndex`); `FIELD_OCCUPIED` until removed | successor inherits a fraction of the old pressure via `orchardReplantSuccessorPressure` |
| Block structure wear (0.5/30 days) | **no path** | — | — | permanent NAV loss (F8) |

## Worked recovery arithmetic (10-acre grape, `open_center`)

- Establish: `10 × 2,200,000 = 22,000,000¢` (`equipment`/cash).
- Prune in the dormant window: `10 × 28,000 = 280,000¢`; thin: `10 × 26,000 = 260,000¢`; harvest: 3 owner hours and no ledger; remove: 2 owner hours.
- After 12 wear events (day 360): condition 94, resale `0.94 × 22,000,000 = 20,680,000¢`; remove → cash +20,680,000, `equipment` still carries 1,320,000¢ with no asset.
- Grade recovery: a missed prune took the same block from factor 0.917 (US No.1) to 0.779 (US No.2); no care action can re-grade a lot already minted. Pruning in the next season restores the factor only for the next harvest.

## Once-only proofs

- `pruneBlock` refuses a second prune in the same season (`lastPruneSeasonStartYear(block, profile) === pruneSeasonStartYear`).
- `thinFruit` refuses a second thin in the same `yearIndex`.
- `harvestBlock` refuses when `field.lastPerennialHarvestYearIndex === clock.yearIndex` or when a real `yieldHistory` row exists for the year (an advisory or skipped row does not block); duplicate lot id returns `DUPLICATE_LOT`.
- `sellPerennialFruitLot` consumes exactly `lot.quantity`; a retry finds no lot (`NO_SUCH_LOT`).
- `removeBlock` removes the block; a retry returns `NO_PERENNIAL_BLOCK`; a second removal cannot double-post salvage.

## Gate verdict

- Recoverable at real cost: **Pass with a gap** — prune, thin, harvest, sell, dispose and remove are paid, bounded and once-only; the worn block structure has no repair path.

