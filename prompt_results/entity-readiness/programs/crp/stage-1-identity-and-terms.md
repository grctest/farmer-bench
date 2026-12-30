# Stage 1 — Identity and terms

The program is `crp` (CRP — a conservation enrolment on eligible land). Published eligibility and timing constants must be state-derived and exposed by `get_programs`.

## Evidence matrix

| Item | Source symbol | Value / behaviour | Evidence class |
|---|---|---|---|
| Program identity | `src/farmbench/tools/registry/leases.ts` (`enroll_crp`, action `enroll_crp`, domain `leases`, phase `M/A/E`) | One registry entry, provider-visible | source-verified |
| Registry uniqueness | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | `enroll_crp` appears exactly once (526 tools total); duplicate registration throws at module load | source-verified |
| Program-eligible parcel feature | `src/farmbench/catalog/data/parcels.json` (`crp_ready_strip_35`, `features: ["program_eligible"]`) | 35 ac, soil class C, auction-able parcel | source-verified |
| Eligible-parcel predicate (catalog) | `src/farmbench/engine/programs.ts#crpCatalogParcelEligible` | exported but **zero production callers** (identifier count 1) | source-verified |
| Eligible-parcel predicate (live) | `src/farmbench/tools/registry/leases.ts` inline `catalogParcel.features.includes('program_eligible')` | enforced on `enroll_crp` | source-verified |
| Rental band | `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS.crp` | 24,500–29,000 ¢/ac/yr, single source | source-verified |
| Mid-band rate | `src/farmbench/engine/calibrated-finance.ts#crpRentalCentsPerAcre` | (24,500+29,000)/2 = **26,750 ¢/ac/yr** | source-verified |
| Annual cap | `CALIBRATED_PROGRAMS.crp.annualCapCents` | **5,000,000¢** per farm-year | source-verified |
| Contract term | `CALIBRATED_PROGRAMS.crp.minContractYears=10`, `max=15`; `#crpContractYears` | min 10 / max 15 / mid-band 13; **`crpContractYears` has zero callers** and no term is persisted | source-verified |
| Payment month/day | `CALIBRATED_PROGRAMS.crp.paymentMonth=10`; `src/farmbench/engine/finance/transfers-night.ts#crpPaymentDay` | `round(((10-1)/12)*365)+1 = **275**` | source-verified |
| Legacy payment day | `src/farmbench/engine/calibrated-finance.ts#CRP_PAYMENT_DAY = 200` | still honoured by `crpRentalNight` (see CR-09) | source-verified |
| No-commercial-use term | `CALIBRATED_PROGRAMS.crp.noCommercialUseWithoutEmergency = true` | declared, **never read** (dead constant) | source-verified |
| Observation of terms | `src/farmbench/tools/registry/observe.ts` `get_programs` | CRP block is emitted **only when `crpParcels.length > 0`**; publishes contract length, payment month, payment day, cap, and `parcels: string[]` (ids only) | source-verified |

## End-to-end trace

- **Public tool / action**: `enroll_crp` (`action: 'enroll_crp'`, domain `leases`, phase `M/A/E`, provider-visible); `get_programs` (`domain: 'observe'`, phase `'*'`).
- **Registration / availability**: `TOOL_REGISTRY` (single entry); `availableToolsForState` admits it in morning/afternoon/evening with no state predicate or prerequisite.
- **Handler**: `enroll_crp` in `src/farmbench/tools/registry/leases.ts` (order 30).
- **Engine mutation**: appends `crp:<parcelId>` to `programsState.applications`; on a leased parcel stamps `conservationRestriction: { code: 'CRP_COVER', noticeDay: LEASE_NOTICE_DAY, clawbackCents: 25000 }` on the lease.
- **Scheduler / Night caller**: `src/farmbench/engine/finance-system.ts` (`createFinanceSystem`) → `crpRentalNight`.
- **Persisted state / invariants**: `programsState.applications` and `programsState.funds` are validated by `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (non-empty unique strings; `crp:` key must have a non-empty parcel segment; finite non-negative fund values). No invariant ties `crp:<parcel>` to a held parcel or to a contract term.
- **Observation / alert**: `get_programs`; `namedDeadlines` emits `crp:rental` once enrolled (`src/farmbench/engine/observe-alerts.ts:1245`).
- **Ledger / NAV settlement**: no ledger posting at enrolment; rent posts at Night (stage 5). No CRP receivable is carried in NAV.
- **Exact source symbols**: `crpCatalogParcelEligible`, `crpRentalCentsPerAcre`, `crpContractYears`, `crpPaymentDay`, `CALIBRATED_PROGRAMS`.

## Stage verdict

**Partially functional.** The program identity, the calibrated band rate, the annual cap and the payment month are single-sourced constants and flow into the live handler and Night payer, and the eligible-parcel predicate is real (via the inline catalog check). But the published 10–15-year commitment is readout metadata only (no persisted term, no expiry, no early-exit cost), `crpContractYears` and `noCommercialUseWithoutEmergency` are dead, and the terms are only visible in `get_programs` *after* enrolment — an agent cannot see the CRP terms before committing.
