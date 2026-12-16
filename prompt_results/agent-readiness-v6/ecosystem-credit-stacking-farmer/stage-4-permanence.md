# Stage 4 - Permanence

Goal: `ecosystemPermanenceClawback` debits a later reversal and `ecosystemCreditsNavCents` books value once.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | cancellation and clawback paths through enrollment tools and Night expiry | committed-artifact |
| Reachable | pass | needs a settled record |
| Executed | pass | cancellation reverses the declared percentage; permanence breach claws back twice the paid amount | committed-artifact |
| Effective | pass | NAV counts only verified records net of registry fee; pending clawback is a projection that mutates nothing | committed-artifact |
| Observable / recoverable | pass | `ecosystemPendingClawbackCents`; alerts | committed-artifact |
| Settled / durable | pass | clawback posts once; expiry retires records | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`, `#ecosystemPendingClawbackCents`, `#ecosystemNavCents`, `#expireEcosystemRecordsForState`.

## Findings

None.
