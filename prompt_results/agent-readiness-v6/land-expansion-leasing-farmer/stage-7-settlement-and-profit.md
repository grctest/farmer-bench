# Stage 7 — Settlement and profit

**Verdict:** Settlement mechanics are live and balanced; expansion payback and covenant/bankruptcy recovery remain **Not verifiable** without a fixed-seed run.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Fixed Night order | `src/farmbench/engine/finance-system.ts#createFinanceSystem:89` (complaints → lifecycles → wear → draw → insurance → payroll → tax → rent → patronage → theft → grants → CRP → machinery lease → property tax → upkeep → …) | source-verified | pass |
| Interest/sweeps/covenants | `lending-night.ts#interestAccrualNight:64`, `#settlementSweepsNight:105`, `#covenantsNight:147` | source-verified | pass |
| Obligations | `obligations-night.ts#leaseRentNight:282`, `#propertyTaxNight:450`, `#machineryLeaseNight:359` | source-verified | pass |
| NAV / invariants / observation | `scoring.ts#computeDetailedNav:1484`; `state/invariants.ts#assertStateInvariants:106`; `observe.ts#buildObservation:2377` | source-verified | pass |
| No land-enterprise double count | `landEnterpriseNavBucket` excluded from NAV total (`lat.md/CHANGELOG`, committed-artifact) | committed-artifact | pass |

## Complete trace

- **Exposed / reachable / executed:** rent/installments, term-loan service, property tax, upkeep, insurance and MMP fees post in a fixed Night order from `createFinanceSystem`.
- **Effective:** cash/receivable/debt sync in one pass; late-payment recovery and covenant finalization have named paths; no duplicate yearly land-enterprise payment found.
- **Observable/recoverable:** obligations/deadlines and lender status disclose the payable wall; bankruptcy/covenant recovery is not runtime-probed.
- **Settled/durable:** one charge per due item; `assertStateInvariants` holds across ticks/year; NAV includes owned/leased land, water, machinery, structures, automation, debt and receivables.
- **Repeatable/economical:** a second lease/acquisition cycle is mechanically repeatable; no payback claim is made. The only open finding is the renegotiation alias drift (F11-01).
- **Finding link:** F11-01.
