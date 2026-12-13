# Stage 5 - Frost, pivot, drainage and winterisation

Arming frost protection, Night resolution from actual temperature, pivot service, drainage outlet, the day-280 winterisation deadline and burst-pipe refusal/repair. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `manage_water_ops` (`frost|pivot|outlet|status`) in `water-operations.ts#waterOpsToolEntries`; `winterise_irrigation` is registered in `field-work.ts` (current owner), not `water.ts` | `src/farmbench/tools/registry/water-operations.ts`; `src/farmbench/tools/registry/field-work.ts` | source-verified | Pass |
| Frost arm | Requires a real field, target day >= today and <= 365, no duplicate arm for the field that night, arm count under `MAX_FROST_ARMS_PER_NIGHT`, and enough cash (`FROST_PROTECTION_COST_CENTS`); else specific codes | `src/farmbench/engine/water-operations.ts#armFrostProtection` (`:344-404`) | source-verified | Pass |
| Night resolution | `advanceWaterOpsNight` resolves armed frost protection at Night from the actual minimum temperature, not the caller forecast | `water-operations.ts#advanceWaterOpsNight`; `src/farmbench/engine/labor-system.ts:559` | source-verified | Pass |
| Frost outcome | Protected crops get a survival factor (0.85 at <= 0 C, 0.7 otherwise) and the protection cost; unprotected crops get 1 with no cost | `src/farmbench/engine/water-rights.ts#frostProtectionOutcome` (`:1365-1378`) | source-verified | Pass |
| Harvest frost gate | A planted field's harvest is gated by the frost rule/override helper | `water-operations.ts#frostHarvestGateForField` (`:779`); `src/farmbench/tools/registry-work-orders.ts` frost gate | source-verified | Pass |
| Pivot service | `servicePivot` repairs pivot condition and resets uniformity; called from `manage_water_ops` | `water-operations.ts#servicePivot` (`:633`) | source-verified | Pass |
| Drainage outlet | `setDrainageOutlet` toggles the outlet; drainage state is bounded by the invariant | `water-operations.ts#setDrainageOutlet` (`:698`); `src/farmbench/engine/state/invariants-extra.ts#assertDrainageState` | source-verified | Pass |
| Setbacks | Field distances are bounded by `boundedFieldSetback` and persisted through `withFieldSetbacks`; a setback breach reduces efficacy at settlement | `water-rights.ts#boundedFieldSetback` (`:1433`), `#withFieldSetbacks` (`:1455`); `#fieldWaterSetbackCheck` | source-verified | Pass |
| Winterisation deadline | `WINTERISATION_DEADLINE_DAY` is 280; status reports due/overdue; completion costs `WINTERISATION_COST_CENTS` (6,000) through the work-order tool and refuses a repeat (`ALREADY_WINTERISED`) | `water-rights.ts#WINTERISATION_DEADLINE_DAY` (`:951`), `#WINTERISATION_COST_CENTS` (`:962`), `#winterisationStatus` (`:991`), `#applyWinteriseCompletion` | source-verified | Pass |
| Burst pipe | A burst blocks irrigation until repaired; `burstPipeOutcome` reports the state and `repair_burst_pipe` is the recovery path; repair clears the burst stamp | `water-rights.ts#burstPipeOutcome` (`:1021`); `#applyBurstFromField`; `#repairBurstPipe` | source-verified | Pass |
| Alerts | A frost/winter notice names the next enabling tool before the deadline/freeze | `water-operations.ts` notices; `water-rights.ts#winterisationStatus` | source-verified | Pass |

## Notes

- The prompt's focus list names `water.ts#waterToolEntries` for winterisation, but the current owner is the field-work group; this audit uses the current owner (source-verified).
- Frost protection is same-day armed and Night-resolved from actual weather, with a per-night cap, so it is neither free nor unlimited (source-verified).
