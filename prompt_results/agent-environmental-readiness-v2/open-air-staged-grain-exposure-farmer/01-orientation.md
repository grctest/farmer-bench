# Stage 1 - Orientation

Does the harvest readout expose staged-lot cover, moisture and hours before the Night pass?

**Verdict: PARTIAL.** Moisture and wet-holding hours are readable for every lot. Cover is
not modelled at all, and staged lots are not distinguished from stored ones.

## What is exposed

- `get_storage_status` (`src/farmbench/tools/registry/observability.ts`, order 1.4)
  returns per-lot `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`,
  `mycotoxinRiskIndex`, `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected`
  and aeration equilibrium from `preSaleStorageRiskView`
  (`src/farmbench/engine/drying.ts`, lines 1758-1860).
- The farm observation's storage slice (`grainStorageView`,
  `src/farmbench/engine/observe-views-slices.ts`, lines 94-267) lists structures and
  *stored* lots with moisture, grade, wet-holding hours, mycotoxin and heating risk.
- The compact storage condition block in `src/farmbench/engine/observe.ts`
  (lines 270-286) lists every lot's `lotId`, `moisturePct` and `condition`.
- `manage_harvest status` (`src/farmbench/tools/registry/harvest-logistics.ts`, lines
  111-131) exposes carts, crews, straw fates, alerts and harvest summaries - no staged
  lots.

## What is missing

- **No cover field anywhere.** There is no staged-lot cover/tarp/vermin state in
  `src/farmbench/engine/state/types.ts` or `storage-state.ts`; `binBaited` exists only on
  structures. `stagedOutdoor` is recomputed each Night from storage assignment
  (`src/farmbench/engine/market-system.ts`, lines 657-661).
- Staged lots are not labelled as staged in any readout, and `grainStorageView` filters to
  `storageStructureId !== undefined` (line 159), so an outdoor lot appears only through
  `get_storage_status` or the thin `storageCondition` list.
- `nextDaySpoilagePct` is computed with wet-bin math for every lot, including staged ones
  (`grainStorageRiskReadout`, `src/farmbench/engine/drying.ts`, lines 1801-1812), so the
  number the agent sees is not the number the Night pass will charge (see OAS-04).
- No hours-before-Night countdown for a staged lot: the staged branch ignores
  `wetHoldingHours` entirely.

## References

- Design intent: `lat.md/crops.md#Yield and harvest`,
  `lat.md/machinery-labor.md#Machinery, labor, and stores`.
- Source: `src/farmbench/engine/observe-views-slices.ts#grainStorageView`,
  `src/farmbench/engine/drying.ts#grainStorageRiskReadout`,
  `src/farmbench/tools/registry/observability.ts#getStorageStatus`.
