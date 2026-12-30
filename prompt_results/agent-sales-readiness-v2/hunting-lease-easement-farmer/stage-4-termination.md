# Stage 4 — Duty settlement and termination

Question for this stage: *does termination apply the 0.2 clawback and clear the field, and
is a missed duty observable?*

## What works (`runtime-probed`, seed 1)

| Step | Result |
|---|---|
| Honour duty on day 1 (`honour_land_enterprise_duty`, `duty_code: 'Easement Stewardship'`) | `OK`; duty gets `acknowledgedYearIndex: 0, acknowledgedDay: 1`; alert flips to "honoured" (severity low) |
| Status preview | `clawbackPreviews: [{ enrollmentId, clawbackCents: 52000 }]` |
| `terminate_land_enterprise {enrollment_id}` | `OK`, `amountCents: -52000`; ledger `gov_payments` debit 52,000 / `cash` credit 52,000 (memo `Land enterprise early exit: conservation_easement`) |
| Field | `enterpriseUse` and `enrolledAcres` deleted; the field is free again |
| Cycle | `cycles: [{ fieldId: F-001, kind: conservation_easement, yearIndex: 0, paidCents: 260000, clawedBackCents: 52000 }]` |
| Repeat terminate | `NOT_FOUND` (legacy `UNKNOWN_ID` normalised) |
| Re-enrol the same field same year | `PRECONDITION_FAILED` (cycle guard) |

Missed duty (engine-level Night sweep, `probes/probe-hunting-lease-breach.ts`, seed 1):

```
enroll hunting_lease 40ac @ day 1      -> OK, other_income +100000
advanceLandEnterpriseNight(day 91 night)
  -> duty breached: true
  -> notice: "Hunting lease: Hunting Lease Safety unhonoured; 20000c clawed back"
  -> ledger other_income debit 20000 / cash credit 20000
  -> alert severity high: "Hunting Lease Safety breached on F-001; clawback posted"
  -> accounts_payable stays 0 when cash covers the clawback
```

So a missed duty is observable (high-severity alert + `LAND_ENTERPRISE_BREACH` notice) and the
20% clawback is posted exactly once, with any shortfall pushed to `accounts_payable`
(`land-enterprises.ts:579-686`). The year-end sweep frees the annual term
(`expiresYearIndex < clock.yearIndex`): after the sweep into year 1 the enrolment list is
empty and `enterpriseUse` / `enrolledAcres` are cleared.

## What is broken or missing

- **F2** — honouring a duty with a wrong code, a second time, or after the due day returns
  `UNKNOWN_DUTY` / `ALREADY_RESOLVED` / `DUTY_OVERDUE`, none of which is a registered result
  code, so the dispatcher turns each into `HARNESS_ERROR` (see
  [stage-2-enrollment.md](stage-2-enrollment.md)). A missed duty is a *normal* agent outcome;
  it must not read as a harness fault.
- **F5** — the same-year re-enrol refusal after termination returns
  `PRECONDITION_FAILED` with `enablingTool: 'create_lease'`. After a buyout the field is
  owned; the real blocker is the cycle guard ("next crop year"). A misleading enabling tool
  sends an agent down a dead end.
- **Breach is cheap by construction** — a missed duty costs 20% of the annual payment and
  leaves the enrolment active with the rest banked. This is a design choice, not a defect,
  but it means the duty is a fee, not a real blockade once cash is in hand; worth a design
  decision if the duty is meant to bite.
- **Duty due day when enrolled late** — `firstDutyDueDay` shifts the due day to
  `enrolledDay + dutyDueDay - 1` capped at 365 (`land-enterprises.ts:192-197`). An agent that
  enrols on day 300 of an easement gets a day-365 duty that the year-end sweep can close
  before it is due; acceptable, but it is not published in the band (the band still says
  `dutyDueDay: 120`).
- **`terminate_land_enterprise` on an expired enrolment** returns `PRECONDITION_FAILED`
  (`land-enterprises.ts:421`) which reads to the agent as "precondition" rather than
  "already expired"; minor.

## Fix pointers

- Register the three duty codes and map the same-year cycle guard to its own refusal with no
  `enablingTool` (findings **F2**, **F5**).
- Consider publishing the effective due day on the enrolment row (it is already stored on
  `enrollment.duties[].dueDay`).
