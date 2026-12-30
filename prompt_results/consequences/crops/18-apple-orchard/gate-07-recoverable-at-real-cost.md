# Gate 07 — Recoverable at real cost

| Trace field | Value |
|---|---|
| Public tool/action and schema | `prune_perennial_block` (`fieldId`), `thin_perennial_fruit` (`fieldId`, `cropLoadPct`), `harvest_perennial_block` (`fieldId`), `sell_perennial_fruit` (`lotId`), `remove_perennial_block` (`fieldId`); disposal through the `donate`, `process_value_added_batch` and forced-sale outlets. |
| Registration / availability predicate | Mutations `M/A/E`; no block predicate. |
| Handler | `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`; disposal wrappers in `community.ts`, `value-added-processing.ts`, `market-channels.ts`. |
| Engine mutation | `applyBlockWork` debits `labor`, credits `cash`; `pruneBlock` clears `frostInjuryPct`; `thinFruit` sets load; `sell` consumes the lot; `dispose` removes the lot; `removeBlock` removes the block/structure and adds salvage. |
| Scheduler / Night caller | Night resets `workedHoursToday` (`labor-system.ts`), enabling the next day's care; monthly structure wear degrades the salvage basis. |
| Persisted state | `workedHoursToday`, care stamps, `frostInjuryPct`, `cropLoadPct`, structure resale, `fieldHistory`. |
| Observation / alert | `perennialBlockAlerts` names the enabling tool; `perennialBlockView.removal` previews salvage before committing. |
| Recovery action | Above; each is bounded once per window/year and priced. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES` → `QUALITY_REFUSED`; paid disposal `FRUIT_DISPOSAL_COST_CENTS = 2_500`; lien guards on sale/remove. |
| Ledger / NAV settlement | `postLedgerEntry`; `consumeInventoryQuantity`; NAV follows. |
| Source symbols | `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `perennialCapacityGate`, `chargePerennialHours` |
| Evidence class | **source-verified** |

## What each recovery can and cannot undo

| Action | Cash / hours | Once-only guard | Clears | Cannot clear |
|---|---|---|---|---|
| `prune_perennial_block` (days 350–70) | 24,000¢/ac + 2 h | `lastPruneSeasonStartYear` (wrap season) | prune ×0.85 defect; `frostInjuryPct` resets to 0 | already-recorded `yieldHistory`, age, load, disease |
| `thin_perennial_fruit` (days 100–160) | 32,000¢/ac + 2 h | `lastThinYearIndex` | the overload term (sets load) | prior year's lot; a missed season's record |
| `harvest_perennial_block` | 3 h, no cash post | `lastPerennialHarvestYearIndex` + real yield row + `FRUIT-…` id | — (it materialises the grade; can't improve it) | a missed year's fruit; prior penalties |
| `sell_perennial_fruit` | none | inventory consumption | — (converts book value to cash) | a refused grade (must dispose) |
| `disposePerennialFruitLot` | 2,500¢ flat, no cash revenue | lot consumption | a refused lot | lost fruit value |
| `remove_perennial_block` | 2 h; salvage = current resale | `lastPerennialRemovalYearIndex`; structure presence | entire block | resale below establishment already written off; same-year harvest charge zeroes salvage |

## Cost bounds and residual damage

- The 12 h/day cap is checked before the engine call, so a blocked action leaves state unchanged
  and returns `OWNER_HOURS_EXCEEDED` with `enablingTool: 'end_day'`; Night resets
  `workedHoursToday` to 0.
- A missed prune cannot be recovered in the same season once the window closes; the factor keeps
  ×0.85 for that year's harvest. Agriculture reality: a later prune restores the next season.
- A missed thin cannot be recovered after day 160; the persisted load remains.
- **No harvest cash cost**: `harvestBlock` posts no harvest labour/operating entry (only 3 owner
  hours), so the harvested lot's `valueCents` is gross of harvest cost (C18). Checked against
  annual `applyHarvestCompletion` which does post cost terms.
- Removal at the resale basis is the only capital exit; there is no partial-acre recovery (C2).

## Gate verdict

**Partially functional.** Prune/thin/harvest/sell/remove are reachable, bounded once and charged
exactly once; frost injury has a priced recovery; removal cannot refund undepreciated capital. The
harvest cost omission and the unrecoverable skipped-year marker (C6) remain.
