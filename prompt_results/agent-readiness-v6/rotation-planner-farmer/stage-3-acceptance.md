# Stage 3 — Acceptance

**Verdict: partially functional.** `rotationAcceptance` is computed on the live planting path, but only refuses under an explicit strict policy.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `rotationAcceptance` is in the planting handler and observability readout | source-verified |
| Reachable | pass | history is read from the field, never caller-supplied | source-verified |
| Executed | pass | `createPlantingWorkOrder` calls it at `registry-work-order-planting.ts:1453` | source-verified |
| Effective | partial | rejection only with `rotationPolicy: strict` (caller arg); default returns `accepted: true` with reasons and a `penaltyFactor` | source-verified |
| Observable | pass | `get_field_status`/zone alerts preview reasons and enabling tool | source-verified |
| Settled/durable | pass | history is bounded and persisted; stale history ages out after four seasons | source-verified |

## Trace

- Engine: `rotationAcceptance` (`field-history.ts:149`), `yearsSinceHistoryCrop` (163), `rotationPenaltyForFieldZone` / `rotationPenaltyForZone`.
- Handler: `createPlantingWorkOrder` (`registry-work-order-planting.ts`), strict policy via `strictPolicyFromInput(input, 'rotationPolicy')`.
- Persisted state: `field.fieldHistory`, `zone.priorCropHistory`, `field.zoneHistories`.
- Observation: acceptance readout in observability.
- Ledger/NAV: none directly.
- Symbols: `ROTATION_INTERVAL_YEARS`, `RotationAcceptance`.

## Notes

- RP-1 (prior R-01): the default path plants a tight rotation; only the caller opt-in turns the verdict into `ROTATION_REJECTED`. The returned `penaltyFactor` (0.7-1) is not consumed by the planting path, only displayed.
- History cannot be caller-forged at this gate: it comes from `field.fieldHistory`.
