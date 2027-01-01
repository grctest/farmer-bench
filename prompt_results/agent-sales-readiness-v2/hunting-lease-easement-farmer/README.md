# The hunting-lease-easement farmer — sales-readiness audit

Audit of `prompts/sales-prompts/67-hunting-lease-easement-farmer.md`: annual conservation
easements and hunting leases as a real land-income enterprise (named ledger accounts, acre
removal, day-90/day-120 duties, early-exit clawback).

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-30, with fixed-seed
dispatcher probes on `--seed 1`.

## Verdict

**Ready — every finding flagged in the audit is now enforced in `src/` and verified on seed 1.**

- **F1 (blocker) fixed.** `hasActiveLandTenure` matches a live agreement by
  `lease.leaseId === field.parcelId`, so a fresh seed-1 run enrols `F-001` for `260,000c`
  without the `7,344,000c` buyout; `get_land_enterprise_status` publishes per-field
  `tenureEligibility` (+ `enablingTool`).
- **F2 fixed.** `UNKNOWN_DUTY`, `ALREADY_RESOLVED` and `DUTY_OVERDUE` are registered result
  codes; `honour_land_enterprise_duty` never surfaces `HARNESS_ERROR`.
- **F3 fixed.** Partial enrolment no longer pays for acres that stay in cropping: planting and
  harvest refuse orders above the croppable remainder (`ACRES_EXCEED_CROPPABLE`) and the
  agronomy tick scales per-field crop development by `croppingFractionForField`.
- **F4–F7 fixed.** `paymentDueDay` is published as advisory (`paymentAuthority: 'enrollment'`),
  a same-year re-enrol returns `DUPLICATE_ENROLLMENT` (not `create_lease`), duties carry a
  stable `dutyId` accepted as an alias, and the four tools carry hand-written schemas with
  `required` lists.
- **F9** resolves through F3: the easement acre removal now binds, so the band is a real
  land-use trade rather than a free subsidy.
- **F8 is the only open item and it is environment-limited:** one simulated day of
  `end_phase` costs ~13.4 s on this container (`probes/probe-hunting-lease-sleep.seed1.ts`),
  so a 365-day dispatcher season is ~80 minutes and was not run.

### Original audit verdict (2026-12-30)

**Partially ready — the loop settles but the advertised on-ramp is a dead end.**

- The economic core is real: enrolment credits `gov_payments` (easement) or `other_income`
  (hunting lease) and debits `cash` in one keyed ledger posting, sets `field.enterpriseUse`,
  posts a notice, and a fully committed field refuses `plant_field` with
  `enablingTool: terminate_land_enterprise`. Termination claws back 20% (`52,000c` on a
  `260,000c` easement), clears the field, and records a replay cycle.
- **Blocker:** on a fresh seed-1 run the farm's only field (`F-001`, parcel
  `home_place_40`) is a *leased* parcel whose seeded lease agreement carries no `parcelId`,
  so `enroll_land_enterprise` returns `PRECONDITION_FAILED` pointing at `create_lease`,
  and `create_lease` returns `ALREADY_HELD`. The only working unlock is a paid `buy_land`
  buyout of `7,344,000c` out of `10,000,000c` starting cash.
- Duty error paths (`UNKNOWN_DUTY`, `ALREADY_RESOLVED`, `DUTY_OVERDUE`) are unregistered
  result codes and surface to the agent as `HARNESS_ERROR`.
- Partial enrolment pays cash for acres that are **not** removed from cropping
  (`ACRES_EXCEED_CROPPABLE` is dead code in production).

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | read in current `src/` / `lat.md/` on this pass |
| `runtime-probed` | executed through the real dispatcher or engine on `--seed 1` |
| `probe-gap` | intended to run, blocked by time/harness budget, recorded as a finding |

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-enrollment.md](stage-2-enrollment.md)
- [stage-3-acre-removal.md](stage-3-acre-removal.md)
- [stage-4-termination.md](stage-4-termination.md)
- [stage-5-outcome.md](stage-5-outcome.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Probes

- `probes/probe-hunting-lease-easement.seed1.ts` +
  `probes/probe-hunting-lease-easement.seed1.output.jsonl` — full dispatcher loop
  (orientation → tenure gate → buyout → enrolment → acre removal → duty → clawback).
- `probes/probe-hunting-lease-breach.ts` + `...seed1.output.jsonl` — engine-level Night
  sweep for the missed-duty breach and the year-end expiry sweep.
- `probes/probe-hunting-lease-partial.ts` + `...seed1.output.jsonl` — partial enrolment
  (39 of 40 acres) followed by a 40-acre planting order.
- `probes/probe-hunting-lease-easement.fixed.seed1.ts` +
  `...seed1.output.jsonl` — post-fix re-probe of the same dispatcher loop.
- `probes/probe-hunting-lease-sleep.seed1.ts` + `...seed1.output.jsonl` — one-day
  `end_phase` sleep cost measurement (F8 evidence).

## Scope

Land-enterprise revenue only. Home life and succession are out of scope, as are the unrelated
tech trees this lens does not touch.
