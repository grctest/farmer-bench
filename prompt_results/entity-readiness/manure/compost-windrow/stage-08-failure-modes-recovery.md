# Stage 08 — Failure modes and recovery — compost windrow

Gate classification: **Rejection codes Pass; Recovery Partial (F-12)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: build guard `INSUFFICIENT_INVENTORY`, `RECORD_CAP_EXCEEDED` | `manure-storage.ts:588-597` |
| source-verified: turn guard `PREREQUISITE`, `ALREADY_CONTAINED` | `manure-storage.ts:639-644` |
| source-verified: apply guard `NOT_READY`, `UNKNOWN_FIELD` | `manure-storage.ts:671-679` |
| source-verified: all codes registered | `tools/tool-codes.ts` |
| source-verified: forged compost nutrient value not accepted | `applyFinishedCompost` derives nutrients from state, no caller amount |

## Full implementation trace

Public tool/action: `manage_manure`.

Schema/registration: codes registered → domain rejections.

Availability: failure arms return unchanged state.

Handler → engine mutation: guards prevent over-drawing feedstock, early re-turn, early apply; success path debits host facility and posts amendment.

Scheduler/Night: no penalty path for missed turns.

Observation/alert: rejection data includes windrowId/fieldId.

Ledger/NAV/settlement: guard paths post nothing.

Invariants: windrow/facility shape validated.

Evidence class: source-verified; no runtime probe.

## Conclusion

Guard paths are specific, non-destructive and registered. The main recovery gap is compliance: an unsafe finished-compost application is neither blocked nor flagged, so there is no priced or corrective path for that breach.
