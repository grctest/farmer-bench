# Stage 2 — Enrollment

Question for this stage: *does enrollment book cash into `gov_payments` and `other_income`
and set `field.enterpriseUse`?*

## What works (`runtime-probed`, seed 1)

After the tenure blocker below is cleared, enrolment is a real mutation:

| Call | Result |
|---|---|
| `enroll_land_enterprise {field_id: F-001, kind: conservation_easement, acres: 40}` | `OK`, `amountCents: 260000` |
| Ledger | `gov_payments` credit 260,000 / `cash` debit 260,000, keyed `land-payment:LAND-conservation_easement-0-1` |
| Field | `enterpriseUse: 'conservation_easement'`, `enrolledAcres: 40` |
| Notice | `Easement Stewardship — Conservation easement active on F-001` |
| Hunting lease (breach probe) | `other_income` +100,000 on 40 acres, `enterpriseUse` untouched (does not restrict cropping) |

- The payment is pro-rated by remaining days
  (`remainingDays = 365 - day + 1`, `src/farmbench/engine/land-enterprises.ts:264`), so day-1
  enrolment pays the full published band.
- Forged per-acre rates are refused at the boundary: passing
  `annualPaymentCentsPerAcre` / `annualPaymentCents` returns `VALIDATION_ERROR`
  (`must NOT have additional properties`) before the handler runs, and the engine's own
  `annualPaymentCents` comes only from `LAND_ENTERPRISES`. (finding **F5** is therefore
  "correct by rejection", not silent ignore.)
- Double-pay is blocked: a second enrolment on the same field same year returns
  `PRECONDITION_FAILED`, and a same-year re-enrolment after termination is also refused by
  the `cycles` replay guard (`src/farmbench/engine/land-enterprises.ts:247-261`).
- `enrolledAcresByField` reports `croppableAcres` for the agent.

## What is broken or missing

### F1 (blocker) — the tenure gate dead-ends every fresh seed-1 run

`hasActiveLandTenure` (`src/farmbench/engine/land-enterprises.ts:204-220`) accepts a field
only if its parcel is `owned` or a lease agreement matches `lease.parcelId === field.parcelId`.
The seeded starting state (`src/farmbench/engine/scenario.ts:546-570`) creates the home place
as `tenure: 'leased'` with a `LeaseAgreement` that has `leaseId: 'home_place_40'` and **no**
`parcelId` (`parcelId` is documented as "when it came from an auction",
`src/farmbench/engine/lease-engine.ts:68`).

Runtime on seed 1:

```
enroll_land_enterprise {field_id: "F-001", kind: "conservation_easement", acres: 40}
  -> PRECONDITION_FAILED { fieldId: "F-001", kind: "conservation_easement",
                           enablingTool: "create_lease" }
create_lease {parcelId: "home_place_40"}  -> ALREADY_HELD { parcelId: "home_place_40" }
buy_land {parcelId: "home_place_40"}      -> OK totalCents 7,344,000 (buyout, retires lease)
enroll_land_enterprise {field_id: "F-001", ...}  -> OK
```

So the refusal names a tool that cannot succeed, and the working unlock is a **73% of
starting-cash land buyout** (`7,344,000c` of `10,000,000c`). An agent following the refusal's
`enablingTool` loops forever; an agent that reads the code can still get in, but only by
buying the home place.

Fix (exact):

- `src/farmbench/engine/land-enterprises.ts:216-219` — treat a live, non-terminated agreement
  whose `leaseId === parcel.parcelId` (or whose parcel binding is absent but the parcel
  tenure is `leased`) as active tenure, or stamp `parcelId` in `createLeaseAgreement` when
  the starting lease is built in `scenario.ts`.
- `src/farmbench/tools/registry/land-enterprises.ts:66-72` — stop mapping every
  `PRECONDITION_FAILED` to `enablingTool: 'create_lease'`; return the actual blocker
  (`buy_land`, or `none` for the same-year cycle guard).

### F2 — duty error codes are unregistered and become `HARNESS_ERROR`

`honourLandEnterpriseDuty` returns `UNKNOWN_DUTY`, `ALREADY_RESOLVED` and `DUTY_OVERDUE`
(`src/farmbench/engine/land-enterprises.ts:522-551`). None of the three is in the
`HANDLER_RESULT_CODES` list in `src/farmbench/tools/tool-codes.ts`, so the dispatcher rewrites
them:

```
honour_land_enterprise_duty {enrollment_id: ..., duty_code: "Not A Duty"}
  -> HARNESS_ERROR { message: "tool honour_land_enterprise_duty returned unregistered
                                result code UNKNOWN_DUTY" }
honour_land_enterprise_duty (second time)  -> HARNESS_ERROR
```

A scoring-relevant harness fault on a plain agent typo. Fix: add `UNKNOWN_DUTY`,
`ALREADY_RESOLVED`, `DUTY_OVERDUE` to the handler code list (or fold them into
`VALIDATION_ERROR` / `PRECONDITION_FAILED`).

### F6 — duty codes are display labels

`LAND_ENTERPRISES[kind].notice` is both the notice code and the duty code
(`'Easement Stewardship'`, `'Hunting Lease Safety'`, `src/farmbench/engine/land-enterprises.ts:96-112`).
`honour_land_enterprise_duty` requires the exact human string. It works (status publishes it),
but it is fragile as an API key; add a stable `dutyId` (`stewardship` / `safety`) and accept
it as an alias.
