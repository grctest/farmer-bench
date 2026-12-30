# Stage 4 — Payment computation

Verify `crpEnrollmentEffects` is consumed by `enroll_crp` (`src/farmbench/tools/registry/leases.ts`), that `crpAnnualPaymentCents` drives the Night rental in `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`, and that no CRP cash reaches the ledger through `postFsaArcPlc` (which filters only `arc_plc:`/`ARC:`/`PLC:` elections).

## Evidence matrix

| Check | Source symbol | Observation | Evidence class |
|---|---|---|---|
| `crpEnrollmentEffects` production caller | `src/farmbench/tools/registry/leases.ts` `enroll_crp` → `enrollmentEffects: crpEnrollmentEffects(held.acres, held.acres, tenure==='leased', leaseId!==undefined)` | **yes**, one live caller — but the `gates` argument is never supplied, so `gateCode` is always `OK` and no gate reason is ever surfaced | source-verified |
| `crpEnrollmentEffects` result persisted? | same | **no** — the return is echoed in tool `data` only; nothing writes `plantableAcres`, `cropInsuranceAcres` or `rentObligationAcres` to state | source-verified |
| `crpEnrollmentEffects` rent semantics | `src/farmbench/engine/programs.ts#crpEnrollmentEffects` | for an **owned** parcel (`rented=false`) `rentObligationAcres` returns `totalAcres` (35) although an owned parcel carries no rent obligation | source-verified |
| Annual payment driver | `src/farmbench/engine/calibrated-finance.ts#crpAnnualPaymentCents(acres)` = `min(5,000,000, round(acres × 26,750))` | single authority shared by the `enroll_crp` quote and `crpRentalNight` | source-verified |
| Night rental uses it | `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` → `Math.min(remainingCapCents, crpAnnualPaymentCents(parcel.acres))` | yes | source-verified |
| Annual cap | `CALIBRATED_PROGRAMS.crp.annualCapCents` (5,000,000¢), `remainingCapCents` decremented per parcel | enforced in the sweep | source-verified |
| 35-acre arithmetic | 35 × 26,750 | **936,250¢** ($9,362.50) per year, well under the 5,000,000¢ cap | source-verified |
| `postFsaArcPlc` CRP isolation | `src/farmbench/engine/programs.ts#postFsaArcPlc` (search filter `entry.startsWith('arc_plc:')`, kinds `ARC`/`PLC`) | no `crp:` key can enter the election map; **no CRP cash** passes through it | source-verified |
| `postFsaArcPlc` caller | `src/farmbench/engine/finance/lending-night.ts:176` (inside `settlementSweepsNight`) | runs on day `FSA_PAYMENT_DAY` = 215 | source-verified |
| `allocateExtendedPrograms` | `src/farmbench/engine/programs.ts#allocateExtendedPrograms` | zero production callers (only public barrels); does **not** call `crpEnrollmentEffects`; no doc claims it does (docs call it a published advisory helper) | source-verified |

## End-to-end trace

- **Public tool / action**: `enroll_crp` returns `annualPaymentCents = crpAnnualPaymentCents(held.acres)` and `nextPaymentDay = crpPaymentDay()`; `get_programs` publishes `annualCapCents`, `paymentMonth`, `paymentDay`.
- **Registration / availability**: as stage 2.
- **Handler**: `enroll_crp` (`leases.ts`); the arithmetic itself lives in `calibrated-finance.ts`.
- **Engine mutation**: the payment itself is a Night ledger posting (stage 5); no mutation in `calibrated-finance.ts`.
- **Scheduler / Night caller**: `createFinanceSystem` → `crpRentalNight`.
- **Persisted state / invariants**: ledger `cash`/`gov_payments`; `programsState.funds['crp_paid:<year>'] = 1`.
- **Observation / alert**: `get_programs` CRP block; `crp_rental` deadline.
- **Ledger / NAV settlement**: `postLedgerEntry(..., debit cash, credit gov_payments, onceKey 'crp_paid:<year>:<parcel>')`; balanced; cash equals ledger `cash` via `accountBalanceCents`.
- **Exact source symbols**: `crpAnnualPaymentCents`, `crpRentalCentsPerAcre`, `crpEnrollmentEffects`, `crpEnrollmentGateCode`, `postFsaArcPlc`, `allocateExtendedPrograms`, `crpPaymentDay`.

## Stage verdict

**Partially functional.** The payment computation is real and single-sourced: `crpAnnualPaymentCents` drives the Night rental and the `enroll_crp` quote, and `postFsaArcPlc` correctly excludes CRP so no CRP cash can route through the FSA ARC/PLC settlement. `crpEnrollmentEffects` does have a production caller in `enroll_crp` (the previously-reported dead-helper finding is resolved), but its gate inputs are never supplied, so the gate result it could carry is dead, and the helper's `rentObligationAcres` readout is wrong for owned parcels.
