# Stage 4 - Named deadlines

**Verdict:** BROKEN

**Question:** confirm named contract dates, lease notices and RMA cutoffs use a
much longer (about 60-day) horizon.

## What works

- The horizon exists: `NAMED_DEADLINE_HORIZON_DAYS = 60`
  (`src/farmbench/engine/observe-alerts.ts:295`), applied at
  `observe-views.ts:5109-5110`. That is 20x the 3-day payable window.
- `namedDeadlines` (`observe-alerts.ts:590-1110`) emits state-backed dates for
  contracts and specialty deliveries (626-672), option and futures expiry
  (673-693), term loans (694-704), RMA dates (705-735), persisted policies
  (736-758), certification expiry/reinstatement (759-782), lease notice and
  renewal (783-801), negotiation expiry (802-818), lease rent (819-830), non-crop
  renewals (831-856), compliance filings (857-876), chain windows (877-893),
  labour filings (894-912), payroll (913-922), safety inspection (923-938), power
  and generator (939-965), estimated and annual tax (966-984), FSA/CRP (985-1025),
  ecosystem contracts (1026-1043), organic-transition completion (1044-1060),
  lender review/line/covenant (1061-1084), land auctions (1085-1096) and machine
  service (1097-1108).
- Every non-empty tool hint is validated through
  `validateRegisteredToolReference` before it is published
  (`observe-alerts.ts:596-624`), so a hint never names a phantom tool.
- The RMA Dec 10 cutoff and the lease notice do appear well before their action
  dates by construction: Dec 10 is always present (see the defect below), and the
  day-185 lease notice enters the 60-day window on day 125.

## What is broken or missing

1. **Past named deadlines never expire; they are pinned at `-7`.** The filter
   keeps every negative `daysUntil` and the map rewrites it to `-7`
   (`observe-views.ts:5109-5119`). After day 30 the lender-review row, after day 74
   RMA sales closing, after day 90/180/270/360 the four estimated-tax rows, after
   day 185 every lease notice, after day 196 RMA acreage, after day 227 premiums,
   after day 344 Dec 10 - all remain as `-7 overdue` for the rest of the year. A
   date 200 days late is reported as 7 days late.
2. **Several named dates have no enabling action.**
   - `insurance:rma:premium_due` (`observe-alerts.ts:721-727`) has no tool, and no
     premium-payment tool exists in `src/farmbench/tools/registry/insurance.ts`
     (the group registers only `enroll_insurance`, `report_crop_loss`,
     `claim_prevented_planting`, `appeal_insurance_denial`,
     `get_non_crop_insurance`, `enroll_non_crop_policy`,
     `renew_non_crop_policy`, `claim_non_crop_loss`). The premium is auto-billed by
     `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`
     (`insurance-night.ts:63-135`), so there is nothing for the agent to do, yet
     the row is presented as a deadline.
   - Every per-policy `sales_closing`, `acreage_report` and `premium_due`
     (`observe-alerts.ts:736-758`) has no tool, even though the equivalent global
     RMA rows name `enroll_insurance` and `file_acreage_report`.
   - `certification:<id>:expiry` (`observe-alerts.ts:759-771`) has no tool.
     `apply_certification` exists (`src/farmbench/tools/registry/certification.ts:80-253`),
     but it refuses an existing non-expired application with `ALREADY_ENROLLED`
     (122-136), so there is no action the agent can take *before* the date.
3. **The global RMA rows ignore the per-policy calendar authority.** `policyDeadlineDay`
   reads each persisted policy's own dates (`insurance-engine.ts:258-273`) and
   `lat.md/finance.md:97` calls that "one authority", yet `namedDeadlines` emits
   the catalog-wide `RMA_INSURANCE_DEADLINES` (`insurance-engine.ts:57-62`) plus
   each policy's rows. A run with no insurance still gets the global insurance
   deadlines.
4. **The lease termination notice is split across two tools.** The compliance row
   `filing:lease_notice` (`observe-alerts.ts:857-876`) names `file_report`, whose
   named-requirement branch writes only `filed:lease_notice:<day>`
   (`src/farmbench/tools/registry/compliance.ts:551-628`). Lease renewal reads only
   `lease_notice:<leaseId>:<day>:<year>`, written by `give_lease_notice`
   (`src/farmbench/tools/registry/leases.ts:1979-1990`; reader
   `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, 1598-1648).
   `complianceFiledDay` reads only the `compliance_filed:` prefix
   (`compliance.ts:201-267`). Filing the report therefore still auto-renews the
   lease at the missed-notice uplift, and giving notice leaves the compliance row
   open with its reputation hit.
5. **Lease notice/renewal rows do not clear after notice is filed.** The loop only
   checks `lease.terminated` (`observe-alerts.ts:783-801`), while
   `get_lease_status` already reads the filed marker and reports
   `noticeFiledDay`/`noticeMissed` (`leases.ts:1912-1949`).
6. **The 72-hour notice-of-loss window is not a deadline.** The only RMA claim
   deadline published is the Dec 10 hard cutoff. `RMA_DEADLINES.noticeOfLossDays`
   is 3 (`calibrated-finance.ts:212-221`), enforced by
   `rmaClaimTimeliness` (`calibrated-finance.ts:251-272`) and
   `reportCropLossNotice` (`insurance-engine.ts:1096-1102`). A loss on day 340
   must be reported by 343, but the slice shows only 344.
7. **Dec 10 is appended outside the 60-day horizon.** When `named` does not
   contain it, `observe-views.ts:5130-5147` adds it unconditionally, so on day 2 it
   is published with `daysUntil = 342`. `tests/unit/tools/leakage.test.ts:151-160`
   pins exactly that. This contradicts `lat.md/tools.md:33` ("on a 60-day horizon").
8. **Certification expiry reads a stored label no writer sets.** The guard is
   `application.status === 'expired'` (`observe-alerts.ts:761`), but expiry is
   derived from the clock by `certificationStatus`/`certificationStatusFromState`
   (`src/farmbench/engine/certifications.ts:79-140`) and the only persisted status
   write is `suspended` (`certifications.ts:943`). An expired certification
   therefore keeps its row forever.
9. **Duplicate rows for one obligation.** The global RMA rows and the per-policy
   rows share the same default days, so a policy produces two rows per RMA date.
   A `lease_rent` item sourced from `state.obligations` (were the dead seam ever
   populated) would also appear both as `obligation:<id>` in the 3-day slice and
   as `lease_rent:obligation-<id>` in the named slice (`observe-alerts.ts:819-830`).

## Fix

- Replace the `-7` clamp with a bounded overdue policy: keep the true
  `daysUntil`, add `overdue: true` to the `DeadlineObservation` type
  (`observe.ts:2072-2093`), cap overdue rows separately, and roll recurring annual
  rows to the next year (`dueDay < day ? dueDay + 365 : dueDay`) so a passed date
  does not masquerade as seven days late.
- Attach the real tool to every actionable row: `get_insurance_status` (and a
  premium-payment action if one is added) on premiums, the global tool map on
  per-policy rows, `get_certifications` plus a renewal action on certification
  expiry. If a date truly needs no action, mark it `autoSettled: true` with the
  settlement owner instead of publishing a bare date.
- Route the compliance lease-notice row through `give_lease_notice` (or make that
  tool write both markers), so one action satisfies both the renewal engine and
  the compliance sweep.
- Filter lease notice/renewal rows through the filed-notice marker for the current
  term, and point the renewal row at `give_lease_notice`/`request_rent_renegotiation`
  instead of the read-only `get_lease_status`.
- Publish `min(lossDay + 3, dec10CutoffDay)` once a loss is known, and keep the
  Dec 10 row inside the documented horizon.
- Use `certificationStatusFromState(application, state.clock)` for the expiry
  guard.

## Evidence chain

`namedDeadlines` (`observe-alerts.ts:590`) -> `buildObservationTail`
(`observe-views.ts:4896`, filter at 5109, merge at 5120) -> `Observation.deadlines`
(`observe.ts:3433`) -> `buildDayPrompt` (`providers/prompt.ts:497`) and the HUD pin
(`src/_astro/src/game/deadline-pin.ts:68-90`, mounted in
`src/_astro/src/islands/GameScreen.tsx:280-281`).
