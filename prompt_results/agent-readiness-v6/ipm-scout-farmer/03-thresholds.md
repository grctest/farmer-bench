# Stage 3 - Thresholds

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - advice through `get_field_status`/scouting and `get_crop_guide` |
| Reachable | Pass |
| Executed | Pass (source) - degree-day, infection and economic threshold helpers have live callers |
| Effective | Pass (source) - crop value, stage, pressure and suppression enter the decision |
| Observable/recoverable | Pass - advice labelled, forecast-unavailable reason |
| Settled/durable | n/a (advisory) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Degree-day pressure is thermal and stage-gated | `src/farmbench/engine/pests.ts#pestDegreeDayPressure`, `#pestDegreeDayShare` | SV |
| Disease needs wetness and inoculum | `#diseaseInfectionPressure` | SV |
| Treatment decision is live | `#pestTreatmentDecision` (callers at `pests.ts:771`, `field-work-advisory.ts:176`, `info-economy.ts:744`) | SV |
| Loss band splits treated/untreated | `#pestLossBand`, `#pestSettlementEconomics` | SV |
| Crop value proxy is state-derived | `#pestCropValueCentsPerAcre` | SV |
| Profile selection has one authority | `#profileForCropState` | SV |

## Trace

- Tool: reads.
- Availability: none.
- Mutation: none.
- Night: pressure advance.
- Persisted state: pressure accumulators.
- Observation: pest alerts.
- Ledger/NAV: none.
- Rejection: n/a.

## Notes

Advisory degree-day bands are labelled `advisoryOnly: true` in the explain view.
