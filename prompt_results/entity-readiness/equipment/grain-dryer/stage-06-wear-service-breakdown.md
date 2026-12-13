# Stage 6 - Wear, service and breakdown

Verdict: **Partially functional** (source-verified). Finding GD-05 (Medium).

## Claim under test

The dryer wears with running hours and can fail mid-batch. A condition/hazard path applies to dryer operation; a failed dryer removes drying capacity and leaves the wet lot on its holding clock; `buildObservation` alerts before failure; service and burner/parts replacement are reachable work orders with cost and time; a broken dryer cannot claim dried grain.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Service gate | `dry_batch` refuses `DRYER_BROKEN` when `dryerIsServiced` is false (`storage.ts` 577-590, 1200-1212), enabling `repair_infrastructure_asset`; the controller checks `outOfService`/`conditionPct <= 0` (`automation-effects.ts` 605-620) | source-verified |
| Wet lot stays on clock | A refused batch returns the unchanged state, so the lot keeps its wet-holding clock | source-verified |
| Service function | `infrastructure-assets.ts#serviceDryer` 2638-2682 restores condition 100 and clears `outOfService` for `DRYER_SERVICE_COST_CENTS` - **no production caller** | source-verified |
| Wear | No code reduces `state.dryer.conditionPct` from running hours; the only write is the service restore | source-verified |
| Alert | No dryer-specific condition alert in `observe-alerts.ts` (machinery alerts do not cover `state.dryer`) | source-verified |

## GD-05 (Medium): no wear/hazard pass and no service caller for the dryer

Nothing wears the dryer: `conditionPct` is written only by `serviceDryer` (to 100), and there is no breakdown roll, mid-batch failure or pre-failure alert for the dryer asset. So the `DRYER_BROKEN` gate can only fire if a snapshot already contains a broken dryer - which a standard run cannot produce. The prompt's "wears with running hours and can fail mid-batch" is not implemented.

Fix: debit condition by accepted bushels/hours in `dry_batch` and the Night controller (through a shared `useDryer` helper), roll a bounded breakdown that stamps `outOfService` + ready tick, and emit a condition alert; wire `serviceDryer` to a storage action. Positive regression: after many batches condition falls and a service restores it. Negative: one small batch leaves condition unchanged and no alert.

## Notes

- The broken-dryer refusal itself is well-formed (specific code, enabling tool) - the gap is producing and recovering from the broken state.
