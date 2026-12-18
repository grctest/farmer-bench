# Findings and fixes - agritourism season revenue

Severity: **High / Medium / Low**. Every finding cites a file/symbol pair with its live-caller
chain, or a fixed-seed probe result. Probe: `bun /tmp/opencode/agri-probe.ts`, seed 1, output
`/tmp/opencode/agri-probe.out`. No test suite was run.

Summary: 2 High, 6 Medium, 4 Low.

---

## High

### F66-1 - Agritourism owner hours bypass the shared owner-hours budget

- Evidence: `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (591-607) enforces
  only its private `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8, `:264`). It never writes
  `extendedSystems.wellbeing.workedHoursToday`, never calls
  `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` (83-90), and never reads
  `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` (549-567).
- Caller chain: `TOOL_REGISTRY` -> `diversificationToolEntries#offer_agritourism`
  (`tools/registry/diversification.ts:149-186`) -> `hostAgritourism`. `ownerHourConflict`'s
  live callers are `tools/registry/finance.ts:2900-2911` (`record_ancillary_income`) and
  `engine/custom-job-market.ts:377`; agritourism is not among them.
- Probe: after hosting 8 owner-hours of events, `ownerHoursUsed` is still `0`.
- Effect: an agent can host a full agritourism day and still bind a full owner field day; fatigue,
  sleep debt and the 12h owner cap never see the work.
- Fix: in `hostAgritourism`, add the event hours to the owner workload and refuse through
  `ownerHourConflict(ownerHoursForState(state).ownerHoursUsed + ownerHours, ownerHoursBudget)`
  (or `recordOperatorHoursWorked` when the event is staffed), returning `CAPACITY_EXCEEDED`
  with the remaining hours.

### F66-2 - The 40-event lifetime cap ends the agritourism season mid-year

- Evidence: `src/farmbench/engine/diversified-enterprises.ts#MAX_AGRITOURISM_EVENTS` (256) is
  checked against the whole persisted list at `hostAgritourism` (608-610) and against the
  invariant cap at `state/invariants-extra.ts#assertDiversifiedState` (261-281). Nothing removes
  an event: `tools/registry/diversification.ts#retire_enterprise` (663-724) accepts only
  `livestock`, `apiary`, `energy` and `digester`.
- Probe: after 40 hosted events (2 real + 38 loop events), the next event returned
  `RECORD_CAP_EXCEEDED`; `afterEvents.events` is `40`.
- Effect: at 2 events/day the enterprise dies after 20 in-season days; at 1 farm tour/day from
  the day-90 tour window the 40-event budget is exhausted on day 129, before u-pick opens on
  day 150. The refusal carries no enabling tool, so the agent has no recovery path.
- Fix: count only the current crop year's events
  (`events.filter(e => e.yearIndex === clock.yearIndex).length`), or age old events out; add an
  agritourism target to `retire_enterprise`; name the enabling tool in the refusal.

---

## Medium

### F66-3 - Standing scaling is a private formula over one neighbour with a wrong default

- Evidence: `hostAgritourism` (611-612) computes `max(0.8, min(1.2, 0.9 + standing/1000))` from
  `state.neighbours?.[0]?.standing ?? 100`; the published authority is
  `src/farmbench/engine/community.ts#communityStandingMultiplier` (144-146),
  `0.95 + standing/1000`, with `COMMUNITY_DEFAULT_STANDING = 50` (`:86`) and
  `averageCommunityStanding` (343-354).
- Probe: at standing 50, `publishedMultiplierAt50 1` vs `agritourismFactorAtStanding50 0.95`.
  The event credits the delta only to `neighbours[0]` (`:648-653`).
- Effect: gross is 5% low at the default standing, depends on array order, can never reach the
  published 1.05 band, and a no-neighbour farm would default to the *maximum* standing.
- Fix: use `communityStandingMultiplier(averageCommunityStanding(state))` (or a named
  counterparty), share it with the standing-delta target, and publish `standingFactor` and
  `standingBasis` in the result and the event record.

### F66-4 - Diversified gross bypasses the ancillary phase cap, season ceiling and dominance guard

- Evidence: `src/farmbench/engine/ancillary-income.ts` defines `PHASE_CAP_CENTS` (17-22),
  `SEASON_ANCILLARY_CAP_CENTS` (29), `cappedAncillaryIncomeCents` (66-75) and
  `ancillaryDominanceGuard` (183-193). `hostAgritourism` calls none of them.
  `record_ancillary_income` does (`tools/registry/finance.ts:3001,3016,3019`).
  `lat.md/enterprise-economics.md#Ancillary income` calls diversified enterprises "the other
  ancillary-income arm".
- Probe: one morning event grossed 102,600c against the 6,000c morning phase cap.
- Effect: the documented "all ancillary income combined" rule is not enforced on this arm. The
  40-event cap incidentally keeps the annual total in the same order as the 4,000,000c season
  ceiling, but per day and per phase the cap is exceeded by multiples - and if F66-2 is fixed,
  the bypass becomes material.
- Fix: route gross through `cappedAncillaryIncomeCents`/`seasonAncillaryRemainingCents` and
  report `ancillaryCapped`/`seasonRemainingCents`, or delete the "ancillary arm" claim and add a
  separate published agritourism ceiling.

### F66-5 - Status and success results do not disclose season, remaining capacity or the policy requirement

- Evidence: `tools/registry/diversification.ts#get_enterprise_status` (421-559) returns the
  static offering table but no `openToday`, no remaining heads/owner hours, and no liability
  requirement; `offer_agritourism` success returns only `revenueCents` (170-178), and
  `hostAgritourism` has no success `data`.
- Probe: `status.hasSeasonToday false`, `status.hasPolicyGate false`,
  `host60.data {"revenueCents":102600}`. The daily caps appear only inside a refusal
  (`overHours.data {... "maxHeadsPerDay":80,"maxOwnerHoursPerDay":8}`).
- Effect: an agent must guess which offering is open, how much capacity remains and how much cover
  an event needs; it cannot see the labour it paid or the standing it gained.
- Fix: add per-offering `openToday`, `remainingHeadsToday`, `remainingOwnerHoursToday`,
  `requiredLiabilityCents`, `policyCoverageOk` and `enablingTool`; return `labourCostCents`,
  `netCents`, `standingDelta` and `ownerHours` on success.

### F66-6 - The agritourism lever is discoverable only after it has already been used

- Evidence: `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance` gates the
  agritourism case on `diversifiedActive` (`:759`, `:871-874`), which is true only once
  `extendedSystems.diversified` exists. `opportunityAvailable` (`:584-586`) returns true for any
  farm with fields or livestock, ignoring season and policy, while the lever's published
  `requires` text says "non-crop cover above 20 heads" (`:196-201`).
- Effect: the observation's opportunity slice never surfaces the lever before the first
  diversified action, and once surfaced it reports `available` even when the agent would be
  refused for season or cover.
- Fix: give agritourism non-zero relevance when a season is open or on a farm with fields, and
  make availability season/cover-aware (or expose a `conditional` state with the missing
  prerequisite).

### F66-7 - Non-crop cover is caller-set and active before any premium is paid

- Evidence: `tools/registry/insurance.ts#enroll_non_crop_policy` (1266-1396) accepts any positive
  `sumInsuredCents` unrelated to the insured asset's value; `policyActive`
  (`non-crop-insurance.ts:164-193`) is purely renewal-day/re-enrolment based, and the premium is
  posted only by `settleDueNonCropPremiums` (`:762-859`) on `renewalDay`.
- Probe: `enroll.code "OK"` with `sumInsuredCents 2000000`, `renewalDay 365` and
  `afterEnroll.cash 10000000` - no premium at enrollment.
- Effect: an agent unlocks the >20-head gate for the whole season with an arbitrary cover amount
  and pays (if at all) at year end. Cover is not tied to a real liability exposure.
- Fix: cap `sumInsuredCents` by the insured asset's value or a published liability limit, and
  either post a pro-rata premium at enrollment or require the current-year premium paid before
  the policy counts as active for `nonCropCoverageForAgritourism`.

### F66-8 - The season model is uncalibrated and has no end-to-end coverage

- Evidence: the windows are declared on the March-based run calendar
  (`src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` 32-73;
  `src/farmbench/core/calendar.ts#calendarDateFromRunDay`), so `u_pick` 150-280 is Jul 28 - Dec 5
  and `school_visits` 120-270 includes summer break; read on a January basis they are plausible
  (u_pick May 30 - Oct 7). Every in-season day pays the same price: `hostAgritourism` consumes no
  RNG and has no demand or weather factor, and there is no venue prerequisite. The offering table
  is labelled "provisional bands" (`:29`) with no calibration band. Agritourism is absent from
  `runner/scripted.ts#SALES_MECHANIC_SCENARIOS` (47-59, consumed by
  `scripts/check-reference-year.ts:266,293`), from every persona and lifecycle driver, and from
  the reference-year artifact; only unit tests touch it.
- Effect: the agent cannot manage demand or weather, the season dates are likely two months off,
  and no gate would catch a regression in this lens.
- Fix: re-author the windows in run-day terms (or convert a Jan-based table through
  `janDayOfYearFromRunDay`), add a demand/weather factor and a venue or capital prerequisite, add
  the constants to the provisional register with a calibration band, and add an `agritourism`
  sales-mechanic scenario plus a persona probe.

---

## Low

### F66-9 - Agritourism labour is posted to an income account

- Evidence: `hostAgritourism` (635-647) debits `custom_work`; `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` (86, 104) classifies `custom_work` as income and `labor` as expense.
  Work-order, payroll and verification labour paths debit `labor` (`crop-completion.ts:1694`,
  `herd-work.ts:164`, `labor-payroll.ts:119`), while real custom-work settlement credits
  `custom_work` (`custom-job-market.ts:437`).
- Probe: `customWorkDelta -10800`, `laborDelta 0`.
- Fix: debit `labor` and keep the cash credit.

### F66-10 - Event records are weakly validated and id allocation is fragile

- Evidence: `state/invariants-extra.ts#assertDiversifiedState` (261-281) checks `heads >= 1`,
  revenue/day bounds but not `offeringId` membership, `heads <= offering.maxHeadsPerDay`,
  `yearIndex`, `labourCostCents` or unique ids; the id is
  `AGRI-${yearIndex}-${events.length + 1}` (`hostAgritourism:655`).
- Effect: a persisted malformed offering would throw in the next `hostAgritourism` call
  (`AGRITOURISM_OFFERINGS[event.offeringId]` is dereferenced at `:585`), and any future pruning
  would reuse ids.
- Fix: validate the full event shape in the invariant, and allocate ids from a persisted
  high-water mark (as `nextDiversifiedAssetId` does for energy).

### F66-11 - The non-crop policy codec is looser on read than on write, and the agritourism gate drops year context

- Evidence: `encodeNonCropPolicy` (`non-crop-insurance.ts:411-449`) rejects negative cents and
  out-of-range renewal days, while `decodeNonCropPolicy` (452-492) accepts any finite/safe
  numbers; `nonCropCoverageForAgritourism` (`programs.ts:1147-1151`) calls `policyActive` without
  the year context that `get_insurance_status` passes (`observe.ts:1229-1244`).
- Effect: a corrupt policy string can decode into a nonsensical policy, and a lapsed-year policy
  could read active in the first days of a new year. Not reachable through the tool surface
  (`encode` gates the write and the state hash gates persistence), but it is an asymmetry in the
  trust boundary.
- Fix: apply the `encode` bounds in `decode`, and pass `{yearIndex, lapsedYearIndex,
  reEnrolledYearIndex}` at the agritourism gate.

### F66-12 - Agritourism postings rely on dispatcher idempotency only

- Evidence: `hostAgritourism` (622-647) posts the revenue and labour entries without a
  `onceKey`; energy, biogas and the non-crop premium all use persisted once keys
  (`energy-settlement:`, `biogas-settlement:`, `noncrop_premium_paid:`).
- Effect: a direct engine caller or a future batch path that re-runs the handler can double-post;
  current safety comes from `invokeTool`'s content/round idempotency
  (`runner/dispatcher.ts#idempotencyKey`, `#invokeTool` 944-966), not from the engine.
- Fix: stamp a per-event id in the ledger memo and guard with `hasLedgerOnceKey`, or allocate the
  event id before posting and key both entries on it.
