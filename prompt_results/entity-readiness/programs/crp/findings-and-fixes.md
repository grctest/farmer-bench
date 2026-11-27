# Findings and fixes — `crp` (Conservation Reserve Program)

Severity-ranked, **source-verified** against current `src/farmbench`. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider. Frame: seed 7, `standard`, default opening with a program-eligible parcel, 365-day horizon; no runtime success claimed.

## CR-01 — Advertised CRP payment contradicts the Night rate [High]

- **Evidence**: `tools/registry/leases.ts#enroll_crp:1718` returns `annualPaymentCents: (held?.acres ?? 0) * CRP_PAYMENT_CENTS_PER_ACRE` with `CRP_PAYMENT_CENTS_PER_ACRE = 15000` (leases.ts:69). `engine/finance/transfers-night.ts#crpRentalNight:366–369` pays `min(remainingCap, crpAnnualPaymentCents(parcel.acres))`; `engine/calibrated-finance.ts#crpAnnualPaymentCents:389–395` uses the midpoint of 24,500–29,000¢/acre (26,750¢) capped at 5,000,000¢ (`CALIBRATED_PROGRAMS.crp`, lines 335–343).
- **Impact**: an agent enrolling 35 acres sees 525,000¢ advertised but roughly 936,250¢ settles at Night — a materially misleading capability readout and a broken budgeting decision.
- **Exact fix**: in `tools/registry/leases.ts#enroll_crp`, replace the flat multiplication with `crpAnnualPaymentCents(held?.acres ?? 0)` from `engine/calibrated-finance.ts` and report `min(annualCapCents, computed)` plus the payment month/day.
- **Positive regression**: the OK response's `annualPaymentCents` equals the value the Night sweep posts for that parcel (before any breach).
- **Negative regression**: a planted-cover breach posts zero rental and the advertised value is not realized.

## CR-02 — Signup window and acreage/deadline gates are not enforced for CRP [Medium]

- **Evidence**: `engine/calibrated-finance.ts#fsaSignupOpen` defines the Sep 16–Dec 11 window (days 259–345) and `lat.md/information-programs.md` publishes it; `tools/registry/leases.ts#enroll_crp:1620–1727` checks only parcel eligibility, duplicate and stacking — no day gate, no acreage-report gate. The day-30/137/215 constants in `engine/programs.ts:119–123` are FSA-ARC/PLC gates; `postFsaArcPlc` never matches `crp:` keys.
- **Impact**: CRP can be enrolled at any point in the season and paid on the October sweep, ignoring the published signup window; the prompt's expected 30/137/215 enforcement does not exist for CRP.
- **Exact fix**: add `fsaSignupOpen(state.clock.day)` (or a dedicated CRP window constant) to the `enroll_crp` eligibility gate with a `SIGNUP_WINDOW_CLOSED` code, or publish the window as advisory-only in `lat.md/information-programs.md` and `get_programs`.
- **Positive regression**: enrollment inside the window succeeds and settles on the payment day; a duplicate returns `ALREADY_ENROLLED`.
- **Negative regression**: enrollment outside the window returns `SIGNUP_WINDOW_CLOSED` with no application marker and no Night cash.

## CR-03 — Prompt premises "no production caller" and "no Night payment" are stale [Low]

- **Evidence**: `crpEnrollmentEffects` is called at `tools/registry/leases.ts:1719` (advisory data in `enroll_crp`); `allocateExtendedPrograms` has no production caller (public barrels only). `crpRentalNight` (`transfers-night.ts:282`) is called from `engine/finance-system.ts:137`, pays calibrated rental and is guarded by `crp_paid:<year>`. `postFsaArcPlc` still filters only `arc_plc:` keys (`engine/programs.ts:1223`), so it is not a CRP payer.
- **Impact**: an audit that stops at `postFsaArcPlc` wrongly records "no CRP payment"; the real path is a different Night subsystem.
- **Exact fix**: documentation-only — update the prompt/`lat.md` to state that CRP is settled by `finance/transfers-night.ts#crpRentalNight`, with `crpEnrollmentEffects` used only as an advisory readout.
- **Positive regression**: an eligible CRP parcel receives exactly one calibrated rental payment on the October sweep and a `crp_paid:<year>` marker.
- **Negative regression**: a `crp:` application produces no `FSA_PAYMENT` ledger line from `postFsaArcPlc`.

## Verified-correct boundaries (not findings)

- `apply_grant programId=crp` redirects to `enroll_crp` and discloses `program_eligible` parcels (`tools/registry/programs.ts:266–289`).
- `enroll_crp` stresses `program_eligible`, owned/leased+active-lease, `ALREADY_ENROLLED`, `PARCEL_NOT_PROGRAM_ELIGIBLE` and `PROGRAM_CONFLICT` (`leases.ts:1633–1686`).
- Breach path: planted cover on enrolled parcel → `CRP_BREACH` notice, 25,000¢ fine (or lease clawback) and unenrollment (`transfers-night.ts:317–365`).
- `get_programs` discloses 10–15 year contract, payment month/day, annual cap and `enroll_crp` enabling tool (`observe.ts:1288–1320`).
- No runtime probe or second-season replay was executed; terminal-state economics are **not verifiable**.
