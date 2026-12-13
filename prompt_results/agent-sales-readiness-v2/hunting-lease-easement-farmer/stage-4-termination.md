# Stage 4 - Termination

Does termination apply the 0.2 clawback and clear the field, and is a missed duty
observable?

- Probe command (intended): `bun run farmbench smoke --seed 1`, enroll, immediately
  terminate, then enroll and terminate again on the same field, reading cash after each
  call; separately, enroll and let the duty due day pass without honouring it.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` :348-431,
  `#enrollLandEnterprise` :174-299, `#sweepExpiredLandEnterprises` :302-338,
  `#advanceLandEnterpriseNight` :498-607,
  `#honourLandEnterpriseDuty` :433-496.
- `src/farmbench/engine/events.ts:1237` - Night caller of `advanceLandEnterpriseNight`.
- Caller `src/farmbench/tools/registry/land-enterprises.ts:64-93`.

## Verdict: mint defect

Works:

- Termination books the full 0.2 clawback against the enterprise account, credits cash
  for what it can and carries the rest to `accounts_payable` (:360-400) - it never
  forgives or blocks the exit.
- A missed duty is observable: the Night pass marks it breached, posts the clawback and a
  `LAND_ENTERPRISE_BREACH` notice (:504-607), and the status alert turns `high`
  (:610-647). Honouring a duty before its due day is refused after the deadline
  (`DUTY_OVERDUE`, :451-454).

Broken (F67-01):

- Termination deletes the enrollment (:401-413), and enrollment only rejects a field
  with an active enrollment (:193-200). Nothing records that the field was already paid
  this year, and the payment once key uses the enrollment id, which increments per
  enrollment (:209-211, :274-280). An agent can therefore loop
  enroll -> terminate -> enroll on the same field, keeping 80% of the prorated annual
  payment each cycle with no cap.

Fix: persist a per-field-year payment marker (or a cooldown) and refuse re-enrollment
after termination in the same year; alternatively claw back the full payment on an exit
inside a minimum holding period.

Findings: F67-01.
