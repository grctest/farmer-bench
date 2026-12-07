# Stage 1-2: Orientation and evidence gate

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Orientation | `get_sales_readiness` / observation ecosystem slice | observe view | read | none | none | reads `ecosystemMarkets.records` | records with status, credits, `settlementQuoteCents` (hardcoded 0), `evidenceLogged` (0), enabling tool | none | `engine/observe-views.ts:1280-1298` | source-verified |
| Evidence gate | `verify_ecosystem_credits` | `advanced-systems.ts:1705-1785`, order 124, phase `*` | `verifyEcosystemCreditsFromState` | sets record status verified/rejected, credits, quote | none | `ecosystemMarkets.records` | `REJECTED` with reasons; `UNKNOWN_RECORD`/`UNKNOWN_PROGRAM` | none | `engine/ecosystem-markets.ts:498-578` | source-verified |
| Credit units | `ecosystemCreditUnits` | engine helper | n/a | computes credits from acres x years x rate x (1 - uncertainty) | none | n/a | in verified record | n/a | `engine/ecosystem-markets.ts:129-149` | source-verified |

## Trace

- Evidence really gates issuance. `verifyEcosystemCreditsFromState` rejects invalid evidence, then checks field/practice eligibility against agent-filed operations, then a cross-program stacking conflict, then calls `verifyEcosystemCreditsForYear`, which rejects missing soil-test evidence and issues exactly one year of credits (`engine/ecosystem-markets.ts:498-578, 421-491`). `ecosystemCreditUnits` is the single unit authority (`:129-149`).
- The tool persists the returned record and returns `OK` only when accepted and verified, otherwise `REJECTED` with reasons (`tools/registry/advanced-systems.ts:1751-1782`).
- Observation gap: the slice publishes `settlementQuoteCents: 0` and `evidenceLogged: 0` literally (`engine/observe-views.ts:1287-1288`) even though the record carries real values. The agent cannot see payment terms or evidence count before the sale.
