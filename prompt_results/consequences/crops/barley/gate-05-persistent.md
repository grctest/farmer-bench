# Gate 5 — Persistent (barley)

Verdict: **Partial.** The stand, history row, bin state, grade loss and receivables survive the year boundary; the named unharvested carry-over marker does not exist for barley, and a stale protein program survives when it should not.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 730-day horizon for year-boundary claims, `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | Skip `harvest_field`; `store_grain`/`manage_storage`; `sell_spot`/`settle_elevator`; next-season `plant_field`. |
| Registration / availability predicate | Phase-gated only. |
| Handler | Harvest `:233`; planting `:661`; storage `storage.ts`. |
| Engine mutation | Year rollover is clock-only `src/farmbench/engine/clock.ts#advancePhase:100-131`; no stand clear. Unharvested marker `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689`; carry-over fitness `#unharvestedCarryoverFitnessFactor:745`; scheduler marker reader `src/farmbench/engine/scheduler/carry-over.ts#carryOverFieldMarkers:30`. |
| Scheduler / Night caller | Scheduler carry-over `carry-over.ts`; Night storage `market-system.ts`. |
| Persisted state | `zone.cropStand` (no rollover reset), `field.fieldHistory` (4 seasons), `residueKgHa`, lot `storageQuality`, `grade`, `proteinInputs`, ledger receivables. |
| Observation / alert | Field status zone stage; no next-season unharvested alert for barley. |
| Recovery action | Harvest the standing crop (window is only a warning); terminate is refused on a healthy non-cover stand (`registry-work-orders.ts#createTerminateWorkOrder`). |
| Buyer / disposal gate | `settledLotPriceCents:476`. |
| Ledger / NAV settlement | Growing-crop NAV persists (`src/farmbench/engine/scoring.ts:1475-1499`); inventory NAV persists. |
| Exact source symbol | `UNHARVESTED_HISTORY_MARKERS` = `{pumpkin, dry_bean}` only; `withPlantingHistoryQuality` (`field-history.ts:663-679`) writes a no-yield row at planting. |
| Evidence class | **Source-verified**. |

## Survives the boundary

- A mature unharvested barley stand survives day 365 unchanged (clock rolls, no field clear), keeps its growing-crop NAV, and blocks replanting (`registry-work-order-planting.ts:848-854`); termination is refused because it is neither failed nor a cover (`createTerminateWorkOrder` → `NOT_A_COVER`).
- Its planting row persists in `fieldHistory` without a yield, so rotation helpers still see the season (4-season retention).
- Bin storage quality, wet-holding hours, grade/feed loss, straw/residue and posted receivables persist as lot/ledger state.

## Does not survive as required

- `UNHARVESTED_HISTORY_MARKERS` has no `barley` entry, so `unharvestedHistoryMarkers` returns `[]`, the successor's `unharvestedCarryoverFitnessFactor` is exactly 1, and the scheduler's carry-over marker view omits it. This repeats the prior audit's F1 and is still open.
- `field.proteinInputs` is never cleared at harvest or planting (`crop-completion-harvest.ts#applyHarvestFieldChanges:404-473` keeps every field key except `cropStand`), so a legacy whole-field barley season's N program is still read by the next barley season's malting gate.
