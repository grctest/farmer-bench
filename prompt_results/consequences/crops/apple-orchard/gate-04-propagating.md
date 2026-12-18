# Gate 4 — Propagating (apple)

**Verdict: Partial.** The block's consequences do reach the NAV structure, the shared owner-hour
budget, the fruit lot, lien holders and the successor field record through real callers. Disease
does not propagate in-season, and the successor disease path is data-dead because nothing writes
non-zero block disease.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | Establish/prune/thin/harvest/sell/remove plus `get_perennial_status` [source-verified]. |
| Registration / availability predicate | `TOOL_REGISTRY`; `M/A/E` mutations, `*` reads [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts` lines 138–706 [source-verified]. |
| Engine mutation | `#establishBlock`, `#applyBlockWork`, `#harvestBlock`, `#removeBlock` [source-verified]. |
| Scheduler / Night caller | `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (structures every day % 30); `src/farmbench/engine/agronomy.ts` lines 1370/1845/2084–2095 (winter stamp); owner hours reset in `src/farmbench/engine/labor-system.ts` lines 380–430 [source-verified]. |
| Persisted state | Structure `PERENNIAL-<fieldId>` with condition/resale/`fullResaleValueCents`; `wellbeing.workedHoursToday`; lot `FRUIT-<fieldId>-<year>`; `fieldHistory` row on removal; pledge markers in `programsState.applications` [source-verified]. |
| Observation / alert | Frost/disease/harvest alerts on the block; payback alerts in observation; structure condition is visible only through generic structure views [source-verified]. |
| Recovery action | Prune, thin, sell lot, remove block; lien release via `pay_off_lien`/`release_lien` [source-verified]. |
| Buyer / disposal gate | Lot sale/lien guard; structure cannot be sold while the block lives (`src/farmbench/tools/registry/structures.ts#structureInUse` lines 59–72) [source-verified]. |
| Ledger / NAV settlement | Structure NAV decline with wear, lot NAV, cash postings [source-verified]. |
| Exact source symbol | `#blockStructureId` (274), `#removeBlock` (1325), `#perennialCapacityGate` (`tools/registry/perennial-blocks.ts` 42), `#orchardReplantSuccessorPressure` (819), `#lienSaleGuard` (`src/farmbench/engine/lender.ts` 844) [source-verified]. |
| Evidence class | source-verified. |

## Propagation paths that are live

1. **Block → NAV structure.** Establishment appends `PERENNIAL-<fieldId>` to `structures`;
   `structuresWearNight` decrements condition 0.5 every 30th day through
   `applyStructureConditionWrite` (`src/farmbench/engine/machinery.ts` lines 540–552), which
   rewrites `resaleValueCents` from the stamped full-condition basis. The structure is priced in
   NAV by `collectRawSums` (`scoring.ts` lines 790–796) and its wear by
   `structureWriteDownCents` (440–458) [source-verified]. Forced-liquidation structures carry a
   0.5 haircut (`FORCED_LIQUIDATION_HAIRCUTS`, line 1057) while `removeBlock` pays the full worn
   resale.
2. **Block → shared owner hours.** All five paid block actions pass `perennialCapacityGate`
   against `OWNER_OPERATOR_BANDS.maxHoursPerDay` (12, `src/farmbench/catalog/data/labour/labour.json`
   line 25) and the persisted `wellbeing.workedHoursToday`; `chargePerennialHours` adds 4/2/2/3/2
   hours after success (`PERENNIAL_OWNER_HOURS`, registry lines 31–33, 42–87)
   [source-verified]. The same persisted hours feed scheduler capacity
   (`src/farmbench/engine/scheduler/capacity.ts` line 558), so orchard care competes with other
   owner work.
3. **Block → fruit lot.** Harvest appends `FRUIT-<fieldId>-<year>` to `inventory`, which is a NAV
   bucket (`collectRawSums` lines 771–779) and the only input to `sell_perennial_fruit`
   [source-verified].
4. **Lot → lien holder.** A lot can receive a warehouse receipt and be pledged
   (`src/farmbench/engine/lender.ts#recordWarehouseReceipt` lines 178–198,
   `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral` lines 781–900), and
   `lienSaleGuard` then blocks its sale (`lender.ts` lines 844–870) [source-verified].
5. **Block → successor field use.** `removeBlock` appends a `fieldHistory` row carrying
   `diseasePressurePct` (lines 1402–1415); a later `establishBlock` on the same field calls
   `orchardReplantSuccessorPressure` (lines 442–465) which scales `rotationPathogenPressure`
   by the worst recorded orchard disease (819–846) [source-verified].

## Propagation gaps

- **Disease does not propagate in-season.** `recordBlockDiseasePressure` (790–812) has no
  caller anywhere in `src/farmbench`; `ROTATION_PATHOGEN_HOST_GROUPS.apple = 'orchard_replant'`
  (`crop-quality.ts` line 1672) therefore only matters if `diseasePressurePct` is already
  non-zero on a history row. Since the only writer of block disease is the (uncalled) function
  and the only history writer copies it at removal, every successor sees 0 and
  `orchardReplantSuccessorPressure` returns 0 (`if (diseasePct <= 0) return 0`) [source-verified].
- **No other block is coupled in the opening.** The standard scenario has one field, so
  cross-block propagation is limited to the shared owner-hour pool; a second block would only
  interact through hours and the structures bucket [source-verified].
- **No in-season neighbour/off-farm spread** exists for block disease (unlike sprayer-carried
  annual resistance). This is a missing seam, not an invented mechanic.
