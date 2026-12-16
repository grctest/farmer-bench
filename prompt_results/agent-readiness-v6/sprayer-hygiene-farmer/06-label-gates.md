# Stage 6 - Label gates

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `spray_field` |
| Reachable | Pass - machine/operator/product/rate |
| Executed | Pass (source) - stage from stand, label checks |
| Effective | Pass (source) - blocking reasons refuse, advisory cuts priced |
| Observable/recoverable | Pass - specific reasons and next tool |
| Settled/durable | Pass (source) - completion once per order |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Label table is the engine authority | `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` | SV |
| Single legality gate | `#checkApplicationLabel`, `#LABEL_VIOLATION_CODE` | SV |
| Stage ladder and allowed stages | `#CROP_STAGE_LADDER`, `#stageAllowed` | SV |
| Drift minimum and buffer | `#DRIFT_MIN_WIND_MHP` (as `DRIFT_MIN_WIND_MPH`), `#bufferMet` | SV |
| REI ticks from hours | `#reiUntilTickFromHours` | SV |
| Resistance after spray | `#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP` | SV |
| Blocking taxonomy is central | `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`, `#isBlockingLabelReason` | SV |

## Trace

- Tool: `spray_field`.
- Availability: stage/rate within label, machine, operator certs.
- Handler mutation: stand spray record, residue, resistance.
- Night: agronomy resistance rebuild.
- Persisted state: spray history, field chemical state.
- Observation: strict label readout.
- Ledger/NAV: product consumed, expense once.
- Rejection/recovery: fix stage/rate/weather and retry.

## Notes

Only current blocking reasons refuse; advisory cuts post once.
