# Stage 10 — Standing and reputation consequences

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| +2 honour / −3 cancel | `machinery.ts:2998-3011`; `coop-system.ts:528-557,1171-1198` | source-verified | Present |
| Next booking reads updated score | `machinery.ts:513-521`; `contractor-capacity.ts:423-437` | source-verified | Present |
| 0/50/100 → 0.8/1.0/1.2 | `contractor-capacity.ts:493` | source-verified | Present |
| Surfaced in status | `machinery.ts:1995-1997` (`get_contractor_market.contractorScore`) | source-verified | Present in market read |

## Trace
`adjustReputation` clamps and stamps the change (`reputation.ts:199-239`). Failure to provide a matching `spray_field` application at Night forfeits the booking with −3 (`coop-system.ts:1108-1120,528-557`); successful settlement grants +2 (`1171-1198`). The next quote uses `getCounterpartyReputation(state,'contractor').score` (`machinery.ts:520`) through the bounded capacity factor. `buildObservation` does not render the score directly, but `get_contractor_market` does (`1995`).

## Verdict
**Functional** for reputation mechanics.
