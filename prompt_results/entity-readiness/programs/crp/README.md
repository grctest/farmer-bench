# CRP conservation reserve program — current-source audit (re-run)

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — parcel-scoped enrollment, stacking/lease gates, a live calibrated Night rental with once-guard, breach fine and lease clawback are present. Gaps: provisional enrollment quote, no FSA-style acreage/deadline gates on CRP, a conditional read-out with no `paidThisYear` flag, an unknown-parcel eligibility hole, and one stale doc claim. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; source arithmetic cannot prove a run reaches payment day with cash. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (held program-eligible parcel `crp_ready_strip_35`, no CRP enrollment), horizon 365 days / 1460 ticks. **source-verified** = direct current `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No `bun test`, check chain, live provider, or dispatcher probe was run. Runtime **not re-probed**; committed artifacts are dated evidence, not proof of today's behavior.

## Live authority (source-verified)

- `tools/registry/programs.ts#apply_grant:266-290` returns `UNSUPPORTED` for `programId='crp'` with `enrollingTool:'enroll_crp'` and a state-derived `eligibleParcels` list.
- `tools/registry/leases.ts#enroll_crp:1634-1747` gates on catalog `program_eligible`, owned/leased tenure, `ALREADY_ENROLLED` and `programStackingConflict`/`programStackingAllowed`, and calls `crpEnrollmentEffects` at `:1739`.
- `engine/finance/transfers-night.ts#crpRentalNight:282-429` pays at `crpPaymentDay()` (October, `calibrated-finance.ts:335-343,371-378`) or legacy day 200, under `CALIBRATED_PROGRAMS.crp.annualCapCents`, with `crp_paid:<year>` once-guard (`:294-295`), a 25,000¢ breach fine and lease clawback. It is invoked by `finance-system.ts:137`.
- `postFsaArcPlc` (`engine/programs.ts:1219-1396`, invoked at `finance/lending-night.ts:127`) filters `arc_plc:` elections only (`:1222-1225`) and is **not** a CRP authority.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| CR-01 | Medium | Enrollment quote uses provisional 15,000¢/acre; Night pays calibrated mid-band 26,750¢/acre |
| CR-02 | Medium | `enroll_crp` has no FSA-style day-30 / day-137 / 5% acreage gates |
| CR-03 | Medium | `catalogParcel === undefined` passes the program-eligible feature gate |
| CR-04 | Low | `get_programs` CRP block is conditional on enrollment and omits the `crp_paid:` once-guard |
| CR-05 | Low | `lat.md/plan-prompts.md` stale: claims `crpEnrollmentEffects` has no production caller |

## Now-fixed (prior claims that no longer reproduce)

- “`crpEnrollmentEffects` has no production caller” — **resolved**: `leases.ts:1739` calls it.
- “No CRP payment at Night” — **resolved**: `crpRentalNight` posts calibrated rent once per year (`transfers-night.ts:282-429`).
- “`postFsaArcPlc` pays CRP” — **resolved**: it filters `arc_plc:` only.
- “A doc claims `allocateExtendedPrograms` routes through `crpEnrollmentEffects`” — **resolved**: `information-programs.md:31` correctly calls both advisory helpers; the only stale claim is `plan-prompts.md:63` (CR-05).
- “`get_programs` does not disclose CRP payment day” — **resolved** for enrolled state: `observe.ts:1362-1369` publishes `paymentDay` and a `crp_rental` deadline (residual CR-04).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-identity-terms.md](stage-01-identity-terms.md) | PASS |
| 2 | [stage-02-eligibility-enrolment.md](stage-02-eligibility-enrolment.md) | PASS with CR-03 |
| 3 | [stage-03-acreage-deadlines-records.md](stage-03-acreage-deadlines-records.md) | PARTIAL (CR-02) |
| 4 | [stage-04-payment-computation.md](stage-04-payment-computation.md) | PARTIAL (CR-01) |
| 5 | [stage-05-night-posting.md](stage-05-night-posting.md) | PASS |
| 6 | [stage-06-live-path-advisory.md](stage-06-live-path-advisory.md) | PASS with CR-05 |
| 7 | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | PARTIAL (CR-04) |
| 8 | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | NOT VERIFIABLE |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** CR-01..CR-05 still open per matching audit; no runtime probe.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 4 finding group(s): CR-01; CR-02; CR-03; CR-04.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
