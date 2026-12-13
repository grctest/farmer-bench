# Stage 8 - Harvest timing: right, too early, too late

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The harvest window is Aug 15-Oct 15, tuber water 75-80% with a 7-14 day holding life. Too early means
immature thin-skinned tubers with low specific gravity, bruising and poor storability; too late means
blight, frost, rot and mud. The moisture helpers must be consumed where a potato grade path applies, potato
grading must not be silently priced as grain moisture, and a blight/frost/drydown forecast must be published
before the agent books the harvester.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Harvest window | `catalog/data/crops/potato.json` (Aug 15-Oct 15) | source-verified |
| Holding life | `catalog/data/grain-handling.json` potato (168-336 h); `src/farmbench/engine/crop-quality.ts#rootHoldingDays` (11 d, POT-07), `#potatoHoldingProfile` | source-verified |
| No grain-moisture pricing | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` returns null for handling classes other than grain/oilseed/hay/produce, so potato `harvestMoisturePct` is null and the grain grade ladder is skipped in `crop-completion-harvest.ts` | source-verified |
| Moisture helpers have live callers | `harvest-moisture.ts#moistureCoupledHarvestLossPct` in `crop-completion-harvest.ts`/`crop-zone-commit.ts`; `harvest.ts#drydownMoisture` via `#moistureSettlementPreview`; `#moistureDiscountCents` in the same preview and elevator settlement | source-verified |
| Early-lift penalty | `crop-quality.ts#potatoCureOutcome` (`daysBeforeMaturity` early penalty and grade cap: >=20 d sample, >=10 d US No. 2) | source-verified |
| Late-lift penalty | `potatoCureOutcome` (`daysDelayed` penalty after 7 days), blight pressure, frost gate `src/farmbench/engine/weather.ts#frostHarvestGate` | source-verified |
| Frost / blight / drydown before booking | `get_field_status` `blightPressure`, `blightProtectantWindow`; `observe-views.ts` `cureForecast` with enabling tools; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | source-verified |

## End-to-end trace

- **Public tool/action:** `harvest_field` (requires `potato_harvester_2row`), `get_field_status`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; root-crop machine gate.
- **Handler:** `createHarvestWorkOrder` -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion`.
- **Engine mutation:** stand retired; lot minted (`cwt`, grade from cure + blight + bruise, `storageQuality`).
- **Scheduler/Night caller:** scheduler completion; agronomy Night root decay after storage.
- **Persisted state/invariants:** lot quality, harvest report; invariants.
- **Observation/alert:** blight/frost/cure forecast before booking.
- **Ledger/NAV settlement:** harvest cost; lot value.

## Discrepancies

- **POT-02 (Medium):** cure is not a temporal phase; the documented cure band is not modeled.
- **POT-07 (Low):** the holding window is collapsed to 11 days.
