# Stage 7 - Conservation restrictions and clawbacks

Stage verdict: **Fully functional** technically.

Conservation restrictions are persisted lease terms with real agronomy and CRP-cover consequences, and a breach posts a ledger clawback rather than a notice.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Restriction term | `LeaseAgreement.conservationRestriction` written on the CRP-cover lease path (registry/leases.ts:2240-2260). |
| Agronomy constraint | [[src/farmbench/engine/agronomy.ts]] 1282 reads an active lease's restriction when deciding whether cover may be worked. |
| Breach detection + clawback | finance/transfers-night.ts:375-390: a CRP-cover restriction is checked and [[src/farmbench/engine/lease-engine.ts#applyLeaseClawback]] (1725-1800) posts a `fines` debit with cash/payable split, once per lease-year key.
| Notice / renewal dates | `LEASE_NOTICE_DAY` on every agreement (lease-engine.ts:267-268); renewal processed on the notice day (1583-1650). |
| Persistence | Restriction and the clawback key live in `leases.agreements` / `programsState.applications`, surviving the year boundary. |

## Findings

None.
