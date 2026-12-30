# Gate 2 — Immediate and stateful

**Verdict: Pass.** Every reachable action posts a persisted state change before any notice is produced. Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | `establish_perennial_block` (required `fieldId` + `cropId` + `trainingSystem`, aliases; optional `dry_run`), `prune_perennial_block` (required field), `thin_perennial_fruit` (required field + `cropLoadPct`), `harvest_perennial_block` (required field), `sell_perennial_fruit` (`lotId`/`lot_id`), `remove_perennial_block` (required field) — `perennial-blocks.ts` registry entries 146.6–150.7 |
| Registration / availability predicate | `perennialBlockToolEntries` (registry line 140); `M/A/E` for mutations, `*` for reads; `perennialCapacityGate` (owner-hour seam) before the engine call |
| Handler | Registry `invoke` handlers; `establish` returns `UNKNOWN_PRODUCT` for non-perennial id or bad training system before any mutation |
| Engine mutation | `establishBlock` (397): writes `fields[i].perennialBlock`, appends structure, `postLedgerEntry`; `pruneBlock` (511)/`thinFruit` (565) → `applyBlockWork` (611): `cropLoadPct`/stamps + `labor`/cash ledger; `harvestBlock` (961): appends lot, sets `field.lastPerennialHarvestYearIndex`, appends real `yieldHistory` entry, backfills skip markers; `sellPerennialFruitLot` (1124): cash posting + `consumeInventoryQuantity`; `removeBlock` (1324): removes block, removes structure, writes `fieldHistory` row, sets `lastPerennialRemovalYearIndex`, posts salvage; `disposePerennialFruitLot` (1256): losses posting + lot removal |
| Scheduler / Night caller | Night `agronomy.ts:1402` writes `frostInjuryPct` via `winterInjuryStampedField`; `structure-wear-night.ts#structuresWearNight` writes `condition` + `resaleValueCents` + `fullResaleValueCents` every 30th day; owner hours reset in `labor-system.ts:452` |
| Persisted state | listed in Gate 1. First mutation per action: establish → `perennialBlock` + `PERENNIAL-<fieldId>` structure + ledger; prune → `lastPruneYearIndex/Day/SeasonStartYear` (+ optional frost clear) + ledger; thin → `lastThinYearIndex/Day`, `cropLoadPct` + ledger; harvest → fruit lot + `lastPerennialHarvestYearIndex` + `yieldHistory`; sell → inventory removal + cash; remove → block + structure removed, `fieldHistory` row |
| Observation / alert | `perennialBlockView` reads the persisted stamps immediately; `perennialBlockAlerts` fires on the persisted `lastPrune*`/`lastThin*`/`frostInjuryPct`/`diseasePressurePct` |
| Recovery action | none needed for gate 2; rejections return `code` with unchanged state |
| Buyer / disposal gate | not reached at mutation time except sale/disposal |
| Ledger / NAV settlement | `postLedgerEntry` (`ledger.ts:150`) is double-entry; `accountBalanceCents(ledger,'cash')` recomputes `finance.cashCents`; structures reprice through `structureNavBasisCents`/`structureWriteDownCents` (`scoring.ts:458,467`) |
| Evidence | source-verified |

## First-effect evidence per action

| Action | First persisted mutation | Ledger / NAV |
|---|---|---|
| `establish_perennial_block` | `fields[i].perennialBlock = { cropId:'grape', trainingSystem, establishedYearIndex, establishedDay, cropLoadPct:70, yieldHistory:[] }`; `structures` gains `PERENNIAL-<fieldId>` at condition 100 | `equipment` debit / `cash` credit `round(acres × 2,200,000 × costFactor)`; NAV: cash↓, structures↑ (net neutral) |
| `prune_perennial_block` (in window 345–60) | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`; cleared `frostInjuryPct:0` if stamped | `labor` debit / cash credit `round(acres × 28,000)` |
| `thin_perennial_fruit` (in window 110–170) | `lastThinYearIndex`, `lastThinDay`, `cropLoadPct = round(input)` | `labor` debit / cash credit `round(acres × 26,000)` |
| `harvest_perennial_block` (bearing) | new lot `FRUIT-<fieldId>-<year>`, `yieldHistory` + `{year, score}`, `lastPerennialHarvestYearIndex` | none at harvest; inventory lot +value |
| `sell_perennial_fruit` | inventory lot consumed; `lastPerennialHarvestYearIndex` guards re-harvest | cash debit / `crop_sales` credit `lot.valueCents` |
| `dispose_perennial_fruit_lot` | lot consumed | `losses` debit / cash credit 2,500¢ |
| `remove_perennial_block` | block removed, structure removed, `fieldHistory` push, `lastPerennialRemovalYearIndex` | cash debit / `equipment` credit `min(resaleValueCents, …)` (charge if same-year harvest = `establishedYearIndex === clock.yearIndex`) |

## Rejections leave state unchanged

`establishBlock` returns `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED` (existing block, or harvest/removal in the current year, or occupied field), `FIELD_OCCUPIED`, `INSUFFICIENT_FUNDS`; `pruneBlock` returns `NO_PERENNIAL_BLOCK`, `PRECONDITION_FAILED` (outside window, already pruned this season), `INSUFFICIENT_FUNDS`; `thinFruit` returns `VALIDATION_ERROR` for non-finite or out-of-0–100 load, `PRECONDITION_FAILED` (outside window or already thinned), `INSUFFICIENT_FUNDS`; `harvestBlock` returns `NOT_BEARING`, `ALREADY_HARVESTED`, `DUPLICATE_LOT`; `sellPerennialFruitLot` returns `QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `INVALID_SALE`; `removeBlock` returns `UNKNOWN_STRUCTURE`, `SALE_REQUIRES_LIEN_RELEASE`. In every rejection the handler returns the original `state`.

## Gate verdict

- Immediate and stateful: **Pass** — first effects are persisted field/block/inventory/structure/ledger mutations, not notices.

