# Stage 1 — Identity, role and reachability (the named-ID question)

## Verdict
**Fully functional** for reachability; the prompt's premise is **wrong** (a named landlord exists).

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `get_reputation` | reputation graph | reputation | none | — | `reputation.counterparties` | score/band | terms/price | `reputation.ts:18,158` | source-verified |
| 1 | landlord key | `COUNTERPARTY.landlord = 'landlord'` | reputation | none | — | counterparty key | `get_reputation` | NAV | `reputation.ts:29` | source-verified |
| 1 | named lessor | `NAMED_LANDLORD_ID = 'landlord-hansen'` | lease-shared | none | — | catalog row | lease/counterparty reads | rent/NAV | `lease-shared.ts:11`; `catalog/data/community/landlords.json:5` | source-verified |
| 1 | key resolution | `landlordReputationKey` maps abstract key to named lessor | reputation | none | — | `LeaseAgreement.landlordId` | reputation read | NAV | `reputation.ts:173-186` | source-verified |
| 1 | negotiation tools | `negotiationToolEntries` | advanced-systems registry | negotiation state | phase | offers | rounds/expiry | rent | `tools/registry/advanced-systems.ts#negotiationToolEntries` | source-verified (symbol) |

## Trace
`COUNTERPARTY.landlord` exists (`reputation.ts:29`) and is seeded like every counterparty
(`reputation.ts:484`). Crucially, the codebase does ship a concrete lessor: `NAMED_LANDLORD_ID =
'landlord-hansen'` (`lease-shared.ts:11`) backed by `catalog/data/community/landlords.json`
(`{ id: 'landlord-hansen', name: 'Hansen Family Farm Lessor', acres: 40 }`). `landlordReputationKey`
resolves the abstract `landlord` key to the named lessor of the first/selected lease so renewal,
renegotiation and NAV read one score (`reputation.ts:173-186`).

## Defect
The prompt instructs the auditor to "critically confirm no named landlord ID exists". That is
contradicted by current source. An agent following the prompt would report a phantom reachability
gap. See LL-01.
