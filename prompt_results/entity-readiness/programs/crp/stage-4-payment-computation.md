# Stage 4 — Payment computation (`crp`)

**Verdict: Pass.** Both named calculations are live, state/catalog-derived and consumed by their production callers; no CRP cash routes through the ARC/PLC posting authority.

Evidence frame: seed `1`, `standard`, default opening, 365-day horizon (recorded, not executed). All current claims are **source-verified**; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `crpAnnualPaymentCents` derives from calibrated band + cap | `engine/calibrated-finance.ts#crpAnnualPaymentCents:416-422`, `#crpRentalCentsPerAcre:385-390`, `CALIBRATED_PROGRAMS.crp:356-364` | source-verified | Pass |
| Enrollment quote calls `crpAnnualPaymentCents` | `tools/registry/leases.ts#enroll_crp:2248` | source-verified | Pass |
| Night rental calls `crpAnnualPaymentCents` | `engine/finance/transfers-night.ts#crpRentalNight:420-423` | source-verified | Pass |
| `crpEnrollmentEffects` has a production caller | `tools/registry/leases.ts:2249-2254`; `engine/programs.ts#crpEnrollmentEffects:755-785` | source-verified | Pass |
| `postFsaArcPlc` filters only `arc_plc:` / ARC / PLC | `engine/programs.ts#postFsaArcPlc:1515-1530`; caller `engine/finance/lending-night.ts:129` | source-verified | Pass |
| No caller-controlled price reaches CRP settlement | `crpAnnualPaymentCents(acres)` takes only acres; `crpRentalNight` uses `parcel.acres` from state (`transfers-night.ts:368,422`) | source-verified | Pass |
| Integer cents / units | `Math.round(acres * centsPerAcre)` (`calibrated-finance.ts:420`), cap in whole cents (`361`) | source-verified | Pass |
| Stale "15000c/acre" provisional rate | `leases.ts#CRP_PAYMENT_CENTS_PER_ACRE:85-86` (exported, zero callers) | source-verified | **Low drift (CRP-07)** |

## Complete trace

- **Exposed** — the calculation helpers are exported as engine API (`public/engine.ts:430`, `public/engine-finance.ts:198`) but are engine authorities, not agent tools; the agent sees the values through `enroll_crp.data.annualPaymentCents` (`leases.ts:2248`) and `get_programs.data.annualCapCents` (`observe.ts:1396`). `source-verified`.
- **Reachable** — `enroll_crp` is phase `M/A/E` and ungated; `crpRentalNight` is reached only through the Night composer (stage 5). `source-verified`.
- **Executed** — both call sites invoke the same helper: enrollment for disclosure, Night for settlement. `crpEnrollmentEffects(totalAcres, crpAcres, rented, consented)` is called with `held.acres` for both acre arguments, yielding `plantableAcres=0`, `cropInsuranceAcres=0`, `rentObligationAcres=0` (owned) and `gateCode:'OK'`. `source-verified`.
- **Effective** — the Night amount `Math.min(remainingCapCents, crpAnnualPaymentCents(parcel.acres))` uses persisted parcel acres; a 35-acre parcel prices at 936,250 cents. No caller price/alias is read. `source-verified`.
- **Observable and recoverable** — quote is in `enroll_crp` result data; the annual cap is in `get_programs`; no APR-style recompute exists (payment is fixed per state). `source-verified`.
- **Settled and durable** — see stage 5 (balanced ledger posting, once marker). `source-verified`.
- **Repeatable and economical** — the same pure helper prices every year; economics not established by a run. `source-verified` / `not verifiable`.

## Findings at this stage

- No open payment-computation defect. The dead provisional constant is tracked as CRP-07 (stage 2/6 register).

## Resolved since prior audit

- Prompt note "`crpEnrollmentEffects` has a production caller in `leases.ts` and CRP cash posts once at Night under the calibrated band" — **confirmed current** at `leases.ts:2249-2254` and `transfers-night.ts:420-423,442` (`source-verified`). Do not re-report as open.
- The `allocateExtendedPrograms` advisory doc claim is accurate in current source: `programs.ts#allocateExtendedPrograms:673-705` does **not** route through `crpEnrollmentEffects`; `lat.md/information-programs.md:37` describes both as advisory helpers while naming `enroll_crp`/`crpRentalNight` as the live path. Prior F-05 is therefore **not re-opened**.
- ARC/PLC helpers `fsaEligibility`, `arcPaymentCents`, `FSA_AGI_CEILING_CENTS`, `FSA_PAYMENT_LIMIT_CENTS` remain live but are confined to the ARC/PLC path (`postFsaArcPlc`), consistent with the prompt's instruction not to apply them to CRP.
