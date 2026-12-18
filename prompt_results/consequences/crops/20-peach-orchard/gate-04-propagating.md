# Gate 4 — Propagating

**Verdict: Partially functional.** Propagation to NAV, shared owner hours, fruit lots,
liens and successor field use is real; propagation between standing blocks and in-season
disease spread are not implemented.

## Propagation paths (all source-verified)

| From | To | Real caller chain | Notes |
|---|---|---|---|
| Establish / wear / remove | NAV structure | `establishBlock:480-494` appends `PERENNIAL-<fieldId>`; `computeNav → collectRawSums → assembleNav` (`scoring.ts:766-773,1027`); `forcedLiquidationNav:1242-1248` applies haircuts; `structuresWearNight → applyStructureConditionWrite` (`finance/structure-wear-night.ts:21-31`, `machinery.ts:540-552`) stamps resale/full basis | A 40-ac block adds 60,000,000¢ structure at condition 100; monthly wear lowers resale 0.5% |
| Any paid action | Shared owner-hour cap | `perennialCapacityGate(state, action)` before handler; `chargePerennialHours` after success (`tools/registry/perennial-blocks.ts:42-87`) | Hours 4/2/2/3/2 (`PERENNIAL_OWNER_HOURS:31-33`) against `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12` (`catalog/data/labour/labour.json:25`) |
| Care/load | Fruit lot quantity & grade | `perennialBlockFactor` → `harvestBlock:1004-1027` → grade/value → inventory | Missed prune and overload propagate into lot economics |
| Fruit lot | Cash / crop_sales | `sell_perennial_fruit` → `sellPerennialFruitLot:1198-1247` | Book value settles once; lot removed via `consumeInventoryQuantity` |
| Fruit lot / structure | Lien holders | `lienSaleGuard(state.programsState?.applications ?? [], lot.id|structureId)` in sale (`:1182`) and removal (`:1353`); enables `pay_off_lien`/`release_lien` via `lender.ts:856-871` | Same truth at both outlets |
| Removal | Successor field use | `removeBlock:1395-1415` writes `fieldHistory` row with `diseasePressurePct` and `lastPerennialRemovalYearIndex`; `establishBlock:442-464` calls `orchardReplantSuccessorPressure` and stamps successor disease | `peach` is in `ROTATION_PATHOGEN_HOST_GROUPS` under `orchard_replant` (`crop-quality.ts:1672-1676`) |
| Frost exposure | Factor / alert / recovery | Night `winterInjuryStampedField` (`agronomy.ts:1370-1375,2082-2088`) → `frostInjuryPct` → factor + `perennial:frost:<fieldId>` alert → paid prune clears | No ledger move at stamp |
| Care stamps | Other blocks | Shared `workedHoursToday` seam only; no cross-block disease/water path | A second block competes for the 12 h/day cap, not for care state |

## Broken or absent propagation

1. **P4 (High)** — `recordBlockDiseasePressure` has no caller, so
   `diseasePressurePct` is never set in play. `removeBlock` writes 0 into
   `fieldHistory`, and `orchardReplantSuccessorPressure` returns 0; the
   `orchard_replant` host group and the disease alert are dead code paths.
   The prompt's N5 "in-season spread" is explicitly absent; only replant succession
   exists, and even that cannot start.
2. **P6 (Medium)** — donation, forced-sale and processing disposal fallbacks
   (`registry/community.ts:226-265`, `registry/market-channels.ts:209-249`,
   `registry/value-added-processing.ts:54-56`) call `disposePerennialFruitLot` without
   `lienSaleGuard`; a pledged fruit lot can lose its collateral through a zero-revenue
   outlet while `sell_perennial_fruit` alone blocks it.
3. **P12 (Medium)** — `remove_perennial_block` failure branch returns only
   `{ fieldId }` (`registry/perennial-blocks.ts:548`), discarding `structureId`,
   `reason` and `enablingTool` produced by `removeBlock:1357-1367`.

## Propagation arithmetic (source-derived, seed 1, noise midpoint unprobed)

- One unpruned bearing block transmits ×0.85 into quantity and (0.767 → US No. 2)
  ×0.85 grade factor: roughly 27,090,000¢ → 19,558,500¢, a 7,531,500¢ difference.
- Overload to load 100 with a missed prune drives factor to 0.614 → `sample`,
  grade refused; the lot can only exit via the 2,500¢ disposal charge.
- Owner hours: establishing (4 h) + pruning (2 h) + thinning (2 h) + harvesting (3 h)
  = 11 h, so a fourth action (2 h) on the same day exceeds the 12 h cap and is refused
  with `OWNER_HOURS_EXCEEDED` and `enablingTool: end_day` — but only when the
  `wellbeing` seam exists (`ownerHourGateDisclosure:89-107` publishes `enforced: false`
  otherwise).

**Technical support:** partially functional (real NAV/labour/lien/successor coupling;
no block-to-block disease path). **Economic:** care neglect propagates materially into
lot value and NAV; the lien/collateral leak and dead disease path are the gaps.
