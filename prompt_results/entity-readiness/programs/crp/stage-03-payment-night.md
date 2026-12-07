# Stages 4-6: Payment computation, Night posting, live path vs advisory

CRP must have a real payment path (or an observable absence), post once per year, and the CRP helper boundary must be documented accurately.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Night payment | `crpRentalNight` | `engine/finance/transfers-night.ts:310-457` | source-verified |
| Night caller | called in finance system | `engine/finance-system.ts:189` | source-verified |
| Rate | calibrated band `24,500-29,000` c/acre | `engine/calibrated-finance.ts:359-361`; `crpAnnualPaymentCents` `418+` | source-verified |
| Annual cap | `annualCapCents = 5_000_000` | `engine/calibrated-finance.ts:365`; `transfers-night.ts:329` | source-verified |
| Once-per-year guard | `crp_paid:<year>` marker in funds | `engine/programs.ts:250-261`; `transfers-night.ts:322-324`, `448-454` | source-verified |
| Ledger posting | cash debit / gov_payments credit | `transfers-night.ts:410-435` | source-verified |
| Breach path | no rental, 25,000c fine (capped by cash) or lease clawback, unenrol | `transfers-night.ts:343-403` | source-verified |
| `postFsaArcPlc` CRP filter | election map only reads `arc_plc:` entries | `engine/programs.ts:1487-1498` | source-verified |
| `crpEnrollmentEffects` caller | real caller in `leases.ts` | `tools/registry/leases.ts:2089-2094` | source-verified |
| `crpEnrollmentEffects` consequence | returned in response data only; not used to mutate plantable/insurance/rent | `tools/registry/leases.ts:2085-2095` | source-verified |
| `allocateExtendedPrograms` callers | none outside barrel re-exports | `engine/programs.ts:649` | source-verified |

## Trace
At the CRP payment day, `crpRentalNight` iterates enrolled `crp:` parcels, skips leased parcels without an active CRP-restricted lease, withholds and penalizes parcels where a non-cover crop stand exists, otherwise posts a rental capped by the remaining annual cap and finally stamps `crp_paid:<year>`. CRP cash therefore never flows through `postFsaArcPlc`, which is correct.

`crpEnrollmentEffects` is called but its `plantableAcres`/`cropInsuranceAcres`/`rentObligationAcres` result is only echoed to the caller. The actual planting restriction for leased parcels is enforced elsewhere (conservation-restricted fields cannot develop a crop, `engine/agronomy.ts:1254-1268`), and the payment breach is enforced retroactively at Night.

## Gate classification
- Executed: **pass** (Night runs, ledger posts, once guard).
- Effective: **partial** - the effects helper is advisory, and breach detection is after the fact.
- Settled/durable: **pass** for cash once per year; cap overflow is silent (see findings).
