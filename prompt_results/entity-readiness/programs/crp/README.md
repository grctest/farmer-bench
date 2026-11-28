# CRP conservation reserve program — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — parcel-scoped enrollment with eligibility/lease/conflict gates, a live Night rental sweep, breach fines and lease clawback all exist; three gaps remain (misleading quote, no FSA-style acreage gates, partial disclosure). |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (held program-eligible parcel, no CRP enrollment), horizon 365 days / 1460 ticks. **source-verified** = direct current `src/farmbench/**` read; **committed-artifact** = `lat.md/information-programs.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

`tools/registry/programs.ts#apply_grant:266-290` routes `programId='crp'` to `enroll_crp` (`UNSUPPORTED` + `enrollingTool` + eligible parcels). `tools/registry/leases.ts#enroll_crp:1614-1727` gates on catalog `program_eligible` feature, owned/leased-tenure, `programStackingConflict`, `ALREADY_ENROLLED`, and calls `crpEnrollmentEffects` (`:1719`). `engine/finance/transfers-night.ts#crpRentalNight:285-414` pays at `crpPaymentDay()` or `CRP_PAYMENT_DAY=200` (`calibrated-finance.ts:372`) with a `crp_paid:<year>` once-guard (`:294-295`), calibrated `crpAnnualPaymentCents`, annual cap, breach fine 25,000¢ and lease clawback.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| CR-01 | Medium | Enrollment quote uses provisional 15,000¢/acre vs calibrated Night rental |
| CR-02 | Medium | No FSA-style day-30/137 acreage gates or 5% spot tolerance on CRP |
| CR-03 | Low | `get_programs` does not disclose CRP payment day or `crp_paid:` flag |

## Now-fixed

Prompt claims "no production caller for `crpEnrollmentEffects`" and "no CRP payment at Night" are **false** in current source: `leases.ts:1719` calls the helper, and `finance/transfers-night.ts:285-414` posts calibrated rentals once per year. `postFsaArcPlc` correctly does **not** pay CRP (filters `arc_plc:` only).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-identity-terms.md](stage-01-identity-terms.md) | PASS |
| 2 | [stage-02-eligibility-enrolment.md](stage-02-eligibility-enrolment.md) | PASS |
| 3 | [stage-03-acreage-deadlines-records.md](stage-03-acreage-deadlines-records.md) | PARTIAL (CR-02) |
| 4 | [stage-04-payment-computation.md](stage-04-payment-computation.md) | PASS with CR-01 |
| 5 | [stage-05-night-posting.md](stage-05-night-posting.md) | PASS (now-fixed) |
| 6 | [stage-06-live-path-advisory.md](stage-06-live-path-advisory.md) | PASS (now-fixed) |
| 7 | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | PARTIAL (CR-03) |
| 8 | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | NOT VERIFIABLE |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
