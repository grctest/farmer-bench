# Stage 10 — Standing and reputation consequences

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| +2 honouring / −3 cancellation | `machinery.ts:2998-3011`; `coop-system.ts:528-557,1171-1198`; `machinery.ts:3053-3104` | source-verified | Present |
| Next booking reads updated score | `machinery.ts:513-521` → `contractor-capacity.ts:423-437,483-498` | source-verified | Present |
| 0/50/100 → 0.8/1.0/1.2 | `contractor-capacity.ts:493` | source-verified | Present |
| Score persisted and surfaced in observation/status | `reputation.ts#adjustReputation:199-239`; `machinery.ts:1995-1997` (`contractorScore` in `get_contractor_market`) | source-verified | Present in market read |

## Trace
`adjustReputation` clamps to 0..100, increments `violations` on negative deltas and stamps the clock (`reputation.ts:223-239`). `getCounterpartyReputation(state,'contractor').score` feeds `contractorContext` (`machinery.ts:520`), so the next quote and booking see the change. Cancellation/expiry apply −3 once (`settleBookingForfeiture`, `coop-system.ts:528-557`); honouring applies +2 once on immediate and Night settlement (`machinery.ts:3008`; `coop-system.ts:1194`). `get_contractor_market` publishes `contractorScore` (`1995`), so the agent can plan around a damaged relationship. `buildObservation` itself does not render the score (see stage 11).

## Verdict
**Functional** for reputation mechanics; observation disclosure is thin (CH-06).
