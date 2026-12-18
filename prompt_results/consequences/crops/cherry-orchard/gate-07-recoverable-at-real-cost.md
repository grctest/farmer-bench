# Gate 7 — Recoverable at real cost (cherry)

Verdict: **Pass.** Prune, thin, harvest, sell, dispose and remove are reachable, charged once and
bounded; no action restores full grade, yield or establishment value for free. Evidence:
source-verified; no runtime probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days.
Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `dispose` through `donate`/processing/forced-sale branches |
| Registration/availability predicate | no gate; `M/A/E` |
| Handler | `perennialBlockToolEntries`; disposal branches in `tools/registry/community.ts:226-265`, `market-channels.ts:209-261`, `value-added-processing.ts:39-82` |
| Engine mutation | `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock` |
| Scheduler/Night caller | none for recovery; synchronous tools |
| Persisted state | prune/thin stamps, `frostInjuryPct: 0`, load, yield history, lot removal, block/structure removal |
| Observation/alert | post-recovery status shows the new stamps; alerts disappear on the next read |
| Recovery action | paid prune (clears injury), paid thin (load), harvest, sell, 2,500¢ disposal, removal |
| Buyer/disposal gate | grade refusal + lien on sale/removal; disposal is the only exit for `sample` |
| Ledger/NAV settlement | each recovery posts exactly once (see table) |
| Exact source symbol | `pruneBlock` 512-563; `disposePerennialFruitLot` 1257-1318; `removeBlock` 1325-1463 |
| Evidence class | source-verified |

## Recovery economics (40 ac cherry)

| Action | Cost | Bounded gain | Residual damage |
|---|---|---|---|
| Prune | 40 × 26,000 = 1,040,000¢ cash + 2 owner h | clears `frostInjuryPct` to 0 and re-opens the season once (`:545-562`) | last year's missed-prune history is not retained; next missed year re-applies ×0.85 |
| Thin | 40 × 28,000 = 1,120,000¢ cash + 2 owner h | sets load once per year (`:595-608`) | cannot be undone after the window; the prior load is overwritten |
| Harvest | 3 owner h | one lot at the settled factor | factor history (biennial) remains, lot remains until sold |
| Sell | 0 cash | converts the lot to cash at book value | lot gone; no standing/capacity gain |
| Dispose | flat 2,500¢ | removes a refused lot | no revenue; the quality failure is not repaired |
| Remove | 2 owner h | releases the worn structure resale as cash | block and future bearing are gone; field history row persists (`:1402-1410`) |

## Once-only proof

- Prune: `lastPruneSeasonStartYear` guard rejects a second prune in the same wrap season (`:533-535`).
- Thin: `lastThinYearIndex === clock.yearIndex` rejects a second thin (`:585-587`).
- Harvest: field `lastPerennialHarvestYearIndex` plus a real `yieldHistory` year entry plus the
  `FRUIT-<fieldId>-<year>` lot-id collision guard (`:977-1003`).
- Sale: the first sale consumes the whole lot (`consumeInventoryQuantity`, `storage-logistics.ts:873-917`);
  a retry returns `NO_SUCH_LOT` (`:1164-1170`).
- Disposal: same lot consumption; a retry returns `NO_SUCH_LOT`.
- Removal: the structure and block are removed in the returned state; a retry returns
  `NO_PERENNIAL_BLOCK` (`:1331-1333`).

## What is *not* freely restored

- Establishment capital is not refundable above the structure's worn resale (`removeBlock` salvage is
  `max(0, structure.resaleValueCents)`, `:1369-1390`), and a harvest in the establishment year zeroes
  salvage (`:1384-1390`).
- A `sample` lot cannot be re-graded; only paid disposal clears it.
- Frost injury is cleared only by the paid prune (or overwritten by another frost, finding C4).
- There is no cold-chain repair because there is no cold-chain consequence (C8).
