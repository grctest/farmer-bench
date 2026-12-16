# Stage 6 - Label gates

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `spray_field`, `activate_work_order`, harvest/re-entry paths |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | Pass (source) - stage, rate, buffer, wind, rainfast, PHI, REI |
| Observable/recoverable | Pass - blocking reasons, supervisor override consequences |
| Settled/durable | Pass (source) - REI stamp persists |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Label authority | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | SV |
| Blocking reasons centralised | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` | SV |
| REI override consequence is recorded | `src/farmbench/engine/application-constraints.ts#reiOverrideConsequence`; `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` | SV |
| Buffer and drift minimum | `#bufferMet`, `#DRIFT_MIN_WIND_MPH` | SV |

## Trace

- Tool: spray + activation + harvest/entry.
- Availability: label conditions.
- Handler mutation: stand spray record, REI stamp.
- Night: agronomy.
- Persisted state: chemistry + REI.
- Observation: strict label readout.
- Ledger/NAV: expense; illness/violation if entering during REI.
- Rejection/recovery: wait or override with logged id.

## Notes

A supervisor override requires a logged id; a bare boolean cannot clear re-entry.
