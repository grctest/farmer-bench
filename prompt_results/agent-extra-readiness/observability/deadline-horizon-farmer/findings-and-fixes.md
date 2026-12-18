# Findings and fixes - deadline horizons

**Verdict: LIVE MECHANICS, UNTRUSTWORTHY FORESIGHT.**
Both horizons reach the agent and every family has a settlement path, but the
named slice decays into stale `-7` rows, several dates have no action, and the
lease-notice deadline is split across two tools. Evidence is source-verified;
runtime-probed: none (operator brief: no tests or season simulations).

**Counts: Critical 0 / High 3 / Medium 7 / Low 9.**

---

## High

### H1 - Past named deadlines never expire; they are pinned at `-7`

- **Evidence:** `src/farmbench/engine/observe-views.ts#buildObservationTail`
  filters named rows with only an upper bound and rewrites every negative value:
  `observe-views.ts:5109-5119` (`.filter(d => d.daysUntil <= 60)` then
  `daysUntil: Math.max(d.daysUntil, -7), overdue: true`).
  `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
  (`observe-alerts.ts:590-1110`) re-emits the rows every round with no lower bound,
  e.g. `lender:review` 1066-1071, `tax:estimated:*` 966-976, RMA rows 705-735,
  lease notice 783-801.
- **Live-caller chain:** `namedDeadlines` -> `buildObservationTail`
  (`observe-views.ts:4896`, 5109) -> `Observation.deadlines`
  (`observe.ts:3433`) -> `buildDayPrompt` (`providers/prompt.ts:497`); on prompt
  overflow `truncatePromptToFloor` keeps the first 8 (`prompt.ts:464`) ->
  HUD `nearestDeadline` (`src/_astro/src/game/deadline-pin.ts:68-90`, mounted at
  `GameScreen.tsx:280-281`).
- **Impact:** from day 31 onward (lender review), day 75 (RMA sales closing),
  day 91 (estimated tax), day 186 (lease notice), and so on, every past date stays
  in the slice as `-7`. A date 200 days late is reported as 7 days late. In the
  full observation these rows sort first; in the 8-deadline prompt floor they can
  consume every retained slot; the HUD pin always selects a stale row. By late
  season the list is guaranteed to contain at least eight stale rows (one lender,
  four tax, RMA sales/acreage/premium/Dec 10), so the foresight mechanic is
  effectively inverted.
- **Fix:** in `observe-views.ts:5109-5119`, filter with a lower bound and keep the
  true value:
  `.filter(d => d.daysUntil >= -7 && d.daysUntil <= NAMED_DEADLINE_HORIZON_DAYS)`;
  add `overdue?: boolean` to `DeadlineObservation` (`observe.ts:2072-2093`); cap
  overdue rows separately from future ones; and in `namedDeadlines` roll
  recurring annual dates to the next occurrence (`dueDay < day ? dueDay + 365 :
  dueDay`) so a passed date does not reappear as `-7`. Prefer non-negative
  `daysUntil` in `deadline-pin.ts` when any exists.

### H2 - The lease termination notice has two unconnected authorities

- **Evidence:** the observation publishes `filing:lease_notice` with enabling tool
  `file_report` (`observe-alerts.ts:857-876`, from
  `COMPLIANCE_FILING_REQUIREMENTS`, `compliance-system.ts:117-124`, whose
  `missedOutcome` is `lease_auto_renews`). `file_report` for a named requirement
  writes only `filed:lease_notice:<day>` (`src/farmbench/tools/registry/compliance.ts:551-628`).
  The renewal engine reads a different marker, `lease_notice:<leaseId>:<day>:<year>`
  (`src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`,
  `lease-engine.ts:1598-1648`), written only by `give_lease_notice`
  (`registry/leases.ts:1979-1990`). `complianceFiledDay` reads only the
  `compliance_filed:` prefix (`engine/compliance.ts:201-267`), and
  `give_lease_notice` does not write it.
- **Live-caller chain:** `nextLeasesOnNoticeDay` is called from the Night tail
  `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`
  (`lending-night.ts:131`); the compliance sweep calls `complianceFiledDay`
  through `sweepComplianceFilings` (`engine/compliance.ts`).
- **Impact:** an agent that follows the visible compliance row's enabling tool
  files the report and still auto-renews the lease with the published +5% missed
  notice uplift (`MISSED_NOTICE_RENT_UPLIFT_PCT`, `lease-engine.ts:361`).
  An agent that calls `give_lease_notice` stops the renewal but leaves the
  compliance row open (reputation hit -1 per the requirement table). Two actions
  are needed for one real-world notice, and neither surface says so.
- **Fix:** make `give_lease_notice` also record the compliance filing (write
  `filed:lease_notice:<day>` / `compliance_filed:lease_notice:...` for the same
  lease and day), and change the compliance row's enabling tool to
  `give_lease_notice`; alternatively, have `file_report` for `lease_notice`
  require a `leaseId` and write the renewal marker through the same helper as
  `give_lease_notice`. One writer, one marker.

### H3 - Named deadlines with no enabling action

- **Evidence:** `observe-alerts.ts:721-727` pushes `insurance:rma:premium_due`
  with no tool; `736-758` pushes per-policy `sales_closing`, `acreage_report` and
  `premium_due` with no tool; `759-771` pushes `certification:*:expiry` with no
  tool.
  - No premium-payment tool exists: `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
    registers only `enroll_insurance` (177), `report_crop_loss` (415),
    `claim_prevented_planting` (689), `appeal_insurance_denial` (944),
    `get_non_crop_insurance` (1109), `enroll_non_crop_policy` (1266),
    `renew_non_crop_policy` (1401), `claim_non_crop_loss` (1442). The premium is
    auto-billed on its due day by
    `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`
    (`insurance-night.ts:63-135`).
  - The certification renewal tool `apply_certification`
    (`registry/certification.ts:80-253`) refuses while a non-expired application
    exists (`ALREADY_ENROLLED`, lines 122-136), so there is no action *before* the
    expiry date either.
- **Live-caller chain:** `namedDeadlines` -> `observe-views.ts:5109-5150` ->
  `Observation.deadlines` -> prompt/HUD. The aim is `get_upcoming_obligations` ->
  `upcomingObligationItems` (`obligations-night.ts:183-218`), which also lists the
  premium with no action.
- **Impact:** the agent is shown a date it cannot act on, which the prompt's lens
  explicitly treats as a finding. The premium can also drive cash negative without
  a `paymentFailureCandidate` because `insuranceBillingNight` posts the cash
  credit unconditionally (`insurance-night.ts:87-108`), unlike lease rent and
  property tax (`obligations-night.ts:426-436`, 629-640).
- **Fix:** either add a real `pay_insurance_premium`/pre-fund action that posts
  the farmer-paid share and stamps `premiumBilledYearIndex`, or mark the rows
  `autoSettled: true` with `settlementOwner: 'insuranceBillingNight'` and attach
  `get_insurance_status` as the read. Reuse the global tool map on per-policy
  rows (`sales_closing` -> `enroll_insurance`, `acreage_report` ->
  `file_acreage_report`). For certification, attach `get_certifications` and add
  a renewal action that works before expiry (e.g. `renew_certification` extending
  `expiresAt` for a fee).

---

## Medium

### M1 - Lease notice/renewal rows persist after the notice is filed

- **Evidence:** `observe-alerts.ts:783-801` guards only `lease.terminated`; it
  never reads the `lease_notice:` marker. `get_lease_status` does read it and
  reports `noticeFiledDay`/`noticeMissed` (`registry/leases.ts:1912-1949`).
- **Impact:** after a timely notice the agent keeps seeing the same notice date
  (and a renewal row) for up to 55 days, may re-issue the notice, and cannot tell
  that the action landed. The renewal row's enabling tool is the read-only
  `get_lease_status`, not the action.
- **Fix:** share the term-scoped notice lookup from `renewLeasesOnNoticeDay` with
  `namedDeadlines`; skip the notice row when a timely notice is on file and set
  the renewal row's tool to `give_lease_notice` (or `request_rent_renegotiation`
  after a miss).

### M2 - Two divergent named-deadline producers

- **Evidence:** the observation uses `observe-alerts.ts#namedDeadlines`
  (590-1110). `get_upcoming_obligations` uses a separate private
  `upcomingNamedDeadlines` (`registry/finance.ts:251-321`, called at 1171-1180)
  that covers only FSA election/acreage/payment, line due, covenant, loan due,
  option/futures expiry, contract delivery, contract appeal and certification
  expiry.
- **Impact:** the tool omits RMA sales closing/acreage/premium/Dec 10, policy
  dates, lease notice/renewal, negotiation expiry, payroll, labour filings,
  safety, power, tax estimates and more, while the observation omits the FSA rows
  unless a program exists. The lease-rent deadline's enabling tool is exactly this
  tool (`observe-alerts.ts:819-830`), so following the hint cannot show the lease
  notice. Two id vocabularies also mean a fix in one surface does not reach the
  other.
- **Fix:** export one `namedDeadlines(state)` and have the tool filter it by the
  requested horizon; delete the local duplicate.

### M3 - The itemised deadline window is 3 days while the aggregate cash view is 14

- **Evidence:** 3-day filter `observe-views.ts:5120-5128` (constant at line 33);
  14-day wall `observe-views.ts:5285-5310`; 30-day tool default
  `obligations-night.ts:68`; 60-day named horizon `observe-alerts.ts:295`.
  `Observation.cashFlow` is aggregate only (`observe.ts:2791-2798`).
- **Impact:** a machinery lease payment, contractor booking, co-op call or
  crop-share settlement due in 10 days appears only as a total, not as a named
  row. Property-tax cash installments are similarly absent from the deadline
  slice (the same-day compliance row is a *filing*, not the payment). An agent
  that reads the deadline list and not the aggregate can miss a payable.
- **Fix:** promote every payable kind from the 60-day wall into the named slice
  (bounded), or add a bounded item list to `cashFlow`; derive the 14 from one
  constant.

### M4 - `state.obligations` has no producer, and its two readers disagree on the year

- **Evidence:** declared at `engine/state/types.ts:391`, initialized empty at
  `engine/scenario.ts:792`, never written anywhere in `src/`. Readers:
  `obligations-night.ts:154-169` (treats `dueDay < day` as next year, so never
  overdue) versus `observe-alerts.ts#obligationDeadline` (346-361, always current
  year, `daysUntil = dueDay - day`).
- **Impact:** the documented "recorded obligations" source is dead on every run
  created here. If a legacy save carries one, on day 363 a day-2 obligation is
  invisible in the 3-day slice (`-361`) while the wall shows it 2 days ahead; the
  wall never flags it overdue.
- **Fix:** add `dueYearIndex` to `ObligationState` and one shared due-date helper
  used by both readers, or remove the dead field and its readers. Same-year
  resolution should be `dueDay >= day ? current : next` in both.

### M5 - The 72-hour notice-of-loss window is not a deadline; only Dec 10 is shown

- **Evidence:** `RMA_DEADLINES.noticeOfLossDays = 3` (`calibrated-finance.ts:216`),
  enforced by `rmaClaimTimeliness` (255-272) and `CROP_CLAIM_NOTICE_DAYS = 3`
  read in `reportCropLossNotice` (`insurance-engine.ts:1003`, 1096-1102). The
  deadline slice publishes only `insurance:rma:dec10_cutoff` (`observe-alerts.ts:728-735`,
  `observe-views.ts:5130-5147`).
- **Impact:** a loss on day 340 must be reported by 343, but the visible date is
  344; a loss on day 335 must be reported by 338 while Dec 10 reads 9 days away.
  The agent can be late while believing it is early. The Dec 10 row also names
  `report_crop_loss` even though the claim needs a filed acreage report and
  proof-of-loss (`registry/insurance.ts:601-617`).
- **Fix:** once a loss is seen/reported for a policy, push
  `min(lossDay + CROP_CLAIM_NOTICE_DAYS, dec10CutoffDay)` as `insurance:claim:<policyId>`
  with `report_crop_loss`; and when Dec 10 is the binding date, include the
  document prerequisites in the row or name `file_acreage_report` first.

### M6 - Certification expiry rows never clear

- **Evidence:** the guard reads a stored label, `application.status === 'expired'`
  (`observe-alerts.ts:761`), but expiry is derived from the clock by
  `certifications.ts#certificationStatus`/`certificationStatusFromState`
  (`certifications.ts:79-140`); the only persisted status write is `suspended`
  (`certifications.ts:943`). Combined with the `-7` clamp (H1), the row persists
  forever.
- **Impact:** a permanent stale row per certification and a misleading date for
  the whole season after expiry.
- **Fix:** guard with `certificationStatusFromState(application, state.clock) === 'expired'`
  (same for the transition-completion loop at 1044-1060).

### M7 - Multi-day sleep never wakes for a deadline

- **Evidence:** `parseSleepRequest` accepts up to 30 days
  (`src/farmbench/runner/phase-controller.ts:41-58`); `criticalAlertIds`
  (`phase-controller.ts:61-63`) delegates to
  `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`
  (`zone-observation.ts:88-104`), whose wake-worthy set is only critical
  `ZONE_STRESS_ALERT`, critical `PEN_HEALTH_ALERT` and `WITHDRAWAL_ACTIVE`.
  `quietDayHint` (`zone-observation.ts:124-148`) does not consider named
  deadlines at all.
- **Impact:** a 30-day sleep can cross the 3-day payable window, the RMA sales closing (day 74), the lease notice (day 185), the premium (day 227) or the Dec 10 cutoff. `interrupt: critical` gives no protection, and the deadline list is only visible before the sleep.
- **Fix:** include the nearest deadline-bearing rows within the requested sleep span in the wake set (or refuse `wake_in_days` past an actionable deadline unless `interrupt: none`), and make `quietDayHint` read the same deadline slice.

---

## Low

### L1 - Per-policy premium deadline reports the gross premium, not the billed share

- **Evidence:** `observe-alerts.ts:752-757` pushes `policy.premiumCents`;
  `insuranceBillingNight` charges
  `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)`
  (`insurance-night.ts:82-86`), which is also what the wall uses
  (`obligations-night.ts:191`).
- **Impact:** the agent plans cash against a larger number than is billed (over-conservative), and the two surfaces disagree.
- **Fix:** use `insuranceSubsidyCents(...)` in the deadline row and label the basis.

### L2 - Duplicated engine constants

- **Evidence:** `LEASE_RENT_DAYS = [1, 215]` (`obligations-night.ts:59`) vs
  `LEASE_INSTALLMENT_DAYS` (`lease-engine.ts:41`);
  `COOP_CALL_PAYABLE_PREFIX`/`_CENTS_PREFIX` (`obligations-night.ts:61-62`) vs
  `coop-system.ts:195-198`.
- **Impact:** a change in the engine authority silently desynchronizes the payable wall and the named deadlines.
- **Fix:** import the engine constants (the leaf modules are cycle-free by design).

### L3 - Prompt truncation drops the due year and overdue flag

- **Evidence:** `providers/prompt.ts:464-471` keeps only `id`, `daysUntil`,
  `dueDay`, `enablingTool`.
- **Impact:** a next-year deadline (lease rent due day 1 in December) reads as due day 1 with no year; an overdue row loses its flag.
- **Fix:** include `dueYearIndex` and `overdue` in the projected fields.

### L4 - The deadlines array is unbounded

- **Evidence:** `observe-views.ts:5120-5150` has no cap or dropped count, unlike
  notices (`MAX_OBSERVED_NOTICES = 100`, line 30) and opportunities (8).
- **Impact:** prompt and HUD payload grow with every policy, lease, contract and stale row; no surface can report what was dropped.
- **Fix:** cap nearest-first with a `deadlinesDropped` count.

### L5 - No committed probe or evidence of deadline lead time

- **Evidence:** `lat.md/finance.md:91` states "no probe has been run"; the
  authorized-probe seam exists but is unauthorized by default
  (`engine/authorized-probe.ts#assertProbeAuthorized`);
  `docs/reference/scripted-year-baseline.json` records only NAV/hash/counts; no
  test asserts `NAMED_DEADLINE_HORIZON_DAYS` or `NEAR_TERM_DEADLINE_DAYS`; the
  only full-list assertion (`tests/unit/tools/leakage.test.ts:151-160`) pins
  the Dec 10 row at day 2, outside the horizon, and family tests pin single rows
  without a horizon or tool-presence check.
- **Impact:** a horizon regression would not fail any gate.
- **Fix:** add the day 14/74/125/185/227/284/344 dispatcher probe described in
  [08-evidence-and-settlement.md](08-evidence-and-settlement.md) and commit its digest.

### L6 - `get_observation` cannot express its documented options

- **Evidence:** the handler reads `includeProvenanceGapReport`
  (`registry/observe.ts:323-329`), and `lat.md/providers.md:79` documents
  `mode: 'delta'`, but the generated read schema keeps only
  `READ_ARG_ALLOWLIST` keys and described ids (`registry.ts:304-328`, 346-389);
  the fallback inventory has no entry for either key
  (`input-schema-fallbacks.json`). Dispatch validation is the same closed schema
  (`registry.ts:882-884`).
- **Impact:** a provider call with either argument is `VALIDATION_ERROR`; the delta mode and provenance-gap report are unreachable from the agent surface.
- **Fix:** add a hand-written closed schema (or allowlist entries) for
  `get_observation`.

### L7 - Planting-window deadlines bypass the observation slice

- **Evidence:** `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`
  (306-338) and `#deadlineObservation` (345-353) are consumed only by
  `get_upcoming_obligations` as `planningDeadlines` (`registry/finance.ts:1171`, 1179);
  `observe-views.ts:5120-5150` never merges them.
- **Impact:** the agent's per-round deadline slice omits the final planting date for every unplanted field - one of the most actionable seasonal deadlines - while a separate tool has it.
- **Fix:** merge a bounded nearest subset into the observation, or document the split in the tool description.

### L8 - `quietDayHint` ignores named deadlines and treats any overdue item as near-term

- **Evidence:** `zone-observation.ts:124-148` reads only `state.obligations`
  and `state.scheduled`, with `daysUntil <= 3` and no lower bound.
- **Impact:** an overdue scheduled item blocks the quiet hint forever, while a lease notice or RMA cutoff two days away does not block it - the opposite of the intended "nothing needs doing" signal.
- **Fix:** derive it from the same bounded deadline slice.

### L9 - Dec 10 is appended outside the documented 60-day horizon

- **Evidence:** `observe-views.ts:5108`, 5130-5147 append the global cutoff whenever `named` filtered it out; on day 2 it carries `daysUntil = 342`.
  `lat.md/tools.md:33` says deadlines use a 60-day horizon;
  `tests/unit/tools/leakage.test.ts:151-160` pins the out-of-horizon row.
- **Impact:** one always-present far-future row, and an undocumented exception to the horizon contract; after day 344 it becomes an H1 stale row.
- **Fix:** drop the fallback (the named list already contains it inside the horizon) or bound it and document the exception.

---

## Verified working (not findings)

- Overdue payables are **kept** by `upcomingObligationItems` while flagged
  overdue (`obligations-night.ts:74-98`); a settled past installment is dropped.
  The wall does not silently lose overdue items.
- Paid lease rent clears from the wall through its ledger once key
  (`obligations-night.ts:228-241`, `ledger.ts:283-297`).
- The 60-day named horizon is merged into the deadline slice rather than
  replacing the short window (`observe-views.ts:5120-5150`).
- The merged slice is deterministically sorted (`observe-views.ts:5148-5150`).
- Enabling-tool hints on named deadlines are validated against the live registry
  before publication (`observe-alerts.ts:596-624`).
- `get_observation` and `get_upcoming_obligations` are registered, admitted in
  every phase, and routed by the dispatcher (`registry.ts:134`, `168`,
  `1054-1088`, `dispatcher.ts:944`).
- Settlement paths for rent, premiums, lease renewal, property tax, RMA claims
  and lender covenants are real state mutations, not notice-only records
  (see [08-evidence-and-settlement.md](08-evidence-and-settlement.md)).
