# Stage 3 — Notice window

Intent: `claimNoticeMet` must enforce 30 days, with a caller attestation unable to waive the deadline (`lat.md/information-programs#Insurance`, `lat.md/finance-night#Insurance and payroll`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` with a forged late-notice attestation, five attempts, seed 1. **Observed ledger delta:** none observable for either variant (injected `EIO`); no forged-attestation outcome fabricated. Source-verified below.

**Source symbols inspected:** `CLAIM_NOTICE_DAYS = 30` (`engine/non-crop-insurance.ts:100`), `claimNoticeMet` (`:103-115`), claim tool day handling (`tools/registry/insurance.ts:1000-1045`), gate (`:1086-1095`), `claimPayoutCents` early return (`:129`), `insurance-engine.ts:706,745` (crop-policy analogue).

- `claimNoticeMet(lossDay, reportedDay, 30)` returns `reportedDay − lossDay <= 30` and rejects a report before the loss (`:108-115`). The claim tool validates caller loss/report days are within 1..365 and not in the future (`:1000-1044`), then **overrides** the caller's reported day with `reportedDay = currentDay` (`:1045`). A caller cannot change the notice clock by attestation.
- `claimPayoutCents` returns 0 when `!noticeMet || !policyActive` (`non-crop-insurance.ts:129`), and the tool answers `CLAIM_DENIED` with `noticeDays: 30` and a named reason before any ledger write (`insurance.ts:1114-1129`).
- Policy activity is also state-derived: `policyActive(policy.renewalDay, state.clock.day, nonCropReEnrolledDay(...), year context)` (`:1096-1105`), so a lapsed policy cannot be attested active.

**Verdict:** `works` — the deadline is engine-clock derived and unwaivable by caller.

**Findings:** none functional.
