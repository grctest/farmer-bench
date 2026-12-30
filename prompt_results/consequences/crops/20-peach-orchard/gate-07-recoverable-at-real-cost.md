# Gate 7 — Recoverable at real cost

**Verdict: PASS (with caveats)** (source-verified; runtime not re-probed).

Every lost peach value has a reachable, once-only, priced recovery or exit: prune clears winter injury at 22,000¢/acre, thin re-sets load at 30,000¢/acre, harvest converts the standing crop to a lot, sale settles at book value, disposal clears a refused lot for 2,500¢, and removal returns only the worn structure resale. None of these silently restores lost grade or full establishment value.

## Trace tuple

- **Public tool / action and schema.** `prune_perennial_block` (`fieldId`), `thin_perennial_fruit` (`fieldId`, `cropLoadPct`), `harvest_perennial_block` (`fieldId`), `sell_perennial_fruit` (`lotId`), `remove_perennial_block` (`fieldId`); disposal via refusal paths of `donate`, `process_value_added_batch`, and forced-sale outlets.
- **Registration and availability predicate.** `perennialBlockToolEntries` (`registry/perennial-blocks.ts:140`), `M/A/E`.
- **Handler.** `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `disposePerennialFruitLot`.
- **Engine mutation.** Patches stamps/state; posts `postLedgerEntry`; consumes inventory; removes block/structure.
- **Scheduler / Night caller.** None for recovery; only wear/frost writers.
- **Persisted state.** After prune: `lastPruneSeasonStartYear`, frost cleared. After thin: new `cropLoadPct`. After sale: lot removed. After removal: block gone, `fieldHistory` row, `lastPerennialRemovalYearIndex`.
- **Observation / alert.** The alerts name these exact tools (`enablingTool`).
- **Recovery action.** Spelling out costs and boundedness below.
- **Buyer / disposal gate.** `sellPerennialFruitLot` gates grade, relabel, lien; disposal has the 2,500¢ cost.
- **Ledger / NAV settlement.** ledger accounts listed below; structure removed from NAV, cash set to ledger balance.
- **Exact source symbols.** `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `FRUIT_DISPOSAL_COST_CENTS`.
- **Evidence class.** source-verified.

## Recovery costs and bounds

| Action | Cost | Bounded? | Residual damage |
|---|---|---|---|
| `prune_perennial_block` | 22,000¢/acre (`labor` debit / `cash` credit); 2 owner hours | Once per dormant season (`lastPruneSeasonStartYear` guard); wrap-aware | Clears `frostInjuryPct`; does **not** restore a missed prior season's grading hindsight, but the current-season ×0.85 is removed for the upcoming harvest |
| `thin_perennial_fruit` | 30,000¢/acre; 2 owner hours | Once per crop year (`lastThinYearIndex`); only in days 90–150 | Set load to ≤ 60 to remove overload; no charge to undo; setting 0 has no penalty (F1) |
| `harvest_perennial_block` | 0¢ cash; 3 owner hours | Once per crop year on the field; once per lot id | Lot value fixed by grade at harvest; cannot re-harvest |
| `sell_perennial_fruit` | 0¢; no owner hours | Lot consumed | Proceeds = book value; refused `sample` blocked |
| `disposePerennialFruitLot` | 2,500¢ flat (`losses` / `cash`) | Lot consumed; refused grade accepted | Refused lots cost money; no revenue |
| `remove_perennial_block` | 0¢ cash; 2 owner hours | Structure removed; `lastPerennialRemovalYearIndex` blocks same-year re-establishment | Salvage = `structure.resaleValueCents`; undepreciated `navBasisCents - salvage` is the removal haircut |
| `establish_perennial_block` | 1,500,000¢/acre open_center (1,575,000 vertical_shoot, 1,770,000 pergola, 1,380,000 spur_pruned) + 4 owner hours | Requires `PERENNIAL-` structure; refused if a harvest/removal happened this crop year, occupied, or insufficient funds | Cannot be accelerated; 3-year bearing gate |

## Failure/retry behavior

- Re-prune same season → `PRECONDITION_FAILED`, no ledger.
- Re-thin same crop year → `PRECONDITION_FAILED`, no ledger.
- Re-harvest same crop year → `ALREADY_HARVESTED` (or `PRECONDITION_FAILED` with `reason: DUPLICATE_LOT` when a stale lot exists); no second lot.
- Re-sell sold lot → `NO_SUCH_LOT`.
- Re-dispose disposed lot → `NO_SUCH_LOT`.
- Re-remove → `NO_PERENNIAL_BLOCK`.
- Insufficient cash → `INSUFFICIENT_FUNDS`, no state change.

## Caveats

- **F1** — `thin_perennial_fruit` accepts `cropLoadPct: 0`; there is no yield loss for under-cropping, so a caller can "recover" from overload at no real cost and never has to thin at all.
- **F3** — a refused `sample` lot remains at book value in NAV until disposed; the disposal cost is the only loss the system records.
- **F15** — establish→remove within 30 days returns the full establishment cost (no wear until day%30), so the capital exit is not charged for a same-month round trip.
- **F2** — an unharvested bearing year is not recoverable retroactively; the crop is simply not taken, with no cost or marker until the next harvest.
