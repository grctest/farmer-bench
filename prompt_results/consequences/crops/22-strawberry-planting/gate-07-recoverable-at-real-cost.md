# Gate 7 — Recoverable at real cost

**Verdict: PARTIAL (source-verified).** Prune, thin, harvest, sell and remove are
reachable, bounded and charged once. No paid action silently restores full grade,
unhaircut value or establishment value. The fatal caveat is **F17**: a frost
injury stamped after the season's paid prune cannot be cleared by the advertised
prune recovery, leaving only full removal.

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | `prune_perennial_block` (fieldId), `thin_perennial_fruit` (fieldId, cropLoadPct), `harvest_perennial_block` (fieldId), `sell_perennial_fruit` (lotId), `remove_perennial_block` (fieldId); `record_block_yield` is advisory only and cannot restore value |
| Registration/availability predicate | `M/A/E`; `perennialCapacityGate` charges 2/2/3/2 hours for prune/thin/harvest/remove and 4 for establish; windows enforced by `inWindow` |
| Handler | registry `invoke` → capacity gate → engine helper → `chargePerennialHours` on success; rejections carry `careWindowData` |
| Engine mutation | `applyBlockWork` posts labor/cash and patches stamps; `harvestBlock` mints lot; `sellPerennialFruitLot` consumes lot and posts cash/crop_sales; `removeBlock` releases structure and posts salvage |
| Scheduler/Night caller | Night frost stamp creates the damage that prune is supposed to clear; day-30 wear creates the structure decay that removal realizes |
| Persisted state | block stamps cleared/patched; lot removed; structure removed; `fieldHistory` row retained |
| Observation/alert | `perennial:frost:<fieldId>` explicitly says "prune to recover or remove the block"; disease alert says "remove at resale and replant" |
| Recovery action | prune (bounded once per dormant season), thin (once/year), harvest (once/field-year), sell (once/lot), remove (terminal) |
| Buyer/disposal gate | refused grade → `QUALITY_REFUSED`; paid disposal 2,500¢; lien guards on sale and removal |
| Ledger/NAV settlement | care cost 12,000/18,000¢ per acre; harvest no ledger; sale cash = book value; disposal loss 2,500¢; removal salvage at structure resale |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#harvestBlock`, `#sellPerennialFruitLot`, `#disposePerennialFruitLot`, `#removeBlock`, `#lastPruneSeasonStartYear`, `#careSeasonStartYear`; `src/farmbench/tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS`, `#perennialCapacityGate`. |
| Evidence class | source-verified. |

## Recovery ledger

| Action | Bounded by | Cost / charge | Restores | Does not restore |
|---|---|---|---|---|
| Prune | `lastPruneSeasonStartYear === careSeasonStartYear` → `PRECONDITION_FAILED` | `round(acres × 12,000)` + 2 owner h | removes ×0.85; clears a frost stamp **only if one was already present at prune time** | yield history, age, prior grade, removal basis |
| Thin | `lastThinYearIndex === yearIndex` → `PRECONDITION_FAILED` | `round(acres × 18,000)` + 2 owner h | sets load to target so overload penalty is 0 | past yield, missed prune, frost |
| Harvest | `lastPerennialHarvestYearIndex === yearIndex` → `ALREADY_HARVESTED` | 3 owner h; no cash cost | creates one lot and one real yield record | a lost year; backfill marks it skipped |
| Sell | lot consumed → second call `NO_SUCH_LOT` | no owner h | cash at recorded book value | unhaircut value, refused grade |
| Dispose | lot consumed → `NO_SUCH_LOT` | `FRUIT_DISPOSAL_COST_CENTS = 2,500` + no owner h | clears a refused lot | any revenue; no sale posted |
| Remove | block gone → `NO_PERENNIAL_BLOCK` | 2 owner h; salvage at worn structure resale | capital exit, history row | establishment cost (haircut `navBasis − salvage` is not posted as a loss — F10) |

## Post-prune frost trap (F17 — High, new)

1. `pruneBlock` patches `frostInjuryPct: 0, lastFrostInjuryYearIndex: clock.yearIndex`
   **only when** `block.frostInjuryPct !== undefined || block.lastFrostInjuryYearIndex
   !== undefined`. A clean prune therefore writes no frost-year stamp.
2. `blockWinterInjuryPctForCold` returns 0 only when `lastFrostInjuryYearIndex ===
   clock.yearIndex` (or the cold is at/above −1 °C, or it is not Night). A later
   Night cold in the same crop year therefore **does** stamp injury.
3. `perennialBlockAlerts` emits `perennial:frost:<fieldId>` with
   `enablingTool: 'prune_perennial_block'`.
4. `pruneBlock` now refuses because `lastPruneSeasonStartYear(block, profile) ===
   careSeasonStartYear(...)`, so the only advertised cheap recovery is
   unreachable for the rest of that season. The block carries the injury into
   harvest (factor `×(1 − min(0.5, injury/100))`, floored at 0.6), usually
   producing a refused `sample` lot. Full removal at resale is the only exit.

Exact fix: stamp `lastFrostInjuryYearIndex` on every paid prune (or give frost
injury its own bounded, once-per-year paid recovery action that is not blocked by
the prune-season guard), and re-disclose the reachable recovery in the alert.

## Paired regressions

- **Positive:** prune on day 1, frost on day 60, then `prune_perennial_block` →
  should succeed (after the fix), clear `frostInjuryPct` to 0, post 12,000¢ once,
  and restore the pre-frost grade at harvest.
- **Negative (current source):** the same sequence returns `PRECONDITION_FAILED`
  from `pruneBlock`; a second prune without frost also returns
  `PRECONDITION_FAILED`; selling the resulting `sample` lot never mints cash;
  removal cannot be repeated and releases the structure exactly once.
