# Findings and fixes - risk-first / insurance-and-survival farmer

Severity: **Critical** (core-loop blocker, state corruption, harness crash, or money mint),
**High** (advertised capability dead, materially misleading, economically exploitable, or
major compliance gap), **Medium** (partial mechanic, hidden state, or material agent
friction), **Low** (localized schema/document/helper drift).

Header: seed `--seed 1` (probe convention), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed** (source-only audit).
Evidence is **source-verified** unless marked otherwise. Prior IDs F16-01 and F16-02 are
preserved: the prompt records F16-01 fixed/re-verified and F16-02 resolved, and this audit
agrees from source that `advanceIncidentsNight` now charges per missed deadline with
deadline once-keys up to `MAX_UNMITIGATED_LOSSES`.

---

## Critical

### F16-03 - Prevented-planting exposure is not bounded by real farm size

**Evidence (source-verified).**
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`enroll_insurance`,
  lines 320-327) validates `insuredAcres` only as finite and non-negative. No maximum
  exists in the provider schema (`src/farmbench/tools/input-schema-fallbacks.ts`, key
  `insuredAcres`) or in `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`
  (lines 277-337), which simply multiplies by it.
- `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`file_acreage_report`,
  lines 1943-1965) accepts any positive `filedAcres` with no cross-check against
  `state.fields`.
- `claim_prevented_planting` (lines 794-804, 864-888) caps acres only against
  `report.filedAcres` and `policy.insuredAcres`, both caller-chosen earlier.
- `insurance-engine.ts#preventedPlantingCentsForCrop` (lines 416-426) then pays
  `acres × APH × coverage × price × factor`.
- Contrast: disaster aid caps acres with `farmAcreageForAid` (`engine/disaster-aid.ts:132-141`,
  checked at `:468-481`), and the borrowing base caps insured acres at growing acres
  (`engine/lender.ts:284-303`) - the settlement path has no equivalent.
- Arithmetic on the opening farm (40 acres, 10M cash cents): a 1,000-acre 80% corn policy
  costs a 1,285,000c gross premium (668,200c farmer-paid after F16-13) and a flood event
  pays `1000 × 205 × 0.8 × 462 × 0.55 = 41,672,400c` (~$416,724).

**Fix.** In `enroll_insurance`, refuse `insuredAcres > farm acreage` (sum of
`state.fields[].acres`, the same derivation as `farmAcreageForAid`). In
`file_acreage_report`, refuse `filedAcres` beyond farm acreage. Re-check both in
`claim_prevented_planting` before scheduling the item.

**Regression scenarios.**
- Positive: `enroll_insurance { insuredAcres: farmAcres + 1 }` returns `VALIDATION_ERROR`;
  `file_acreage_report { filedAcres: farmAcres + 1 }` returns `INVALID_ACRES`;
  `claim_prevented_planting` cannot exceed farm acreage.
- Negative: a 40-acre claim on the opening farm still pays its 40-acre indemnity, and a
  filed report smaller than the farm still works.

### F16-04 - Every same-crop policy settles a full indemnity

**Evidence (source-verified).**
- `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (lines
  192-444) loops over `updatedPolicies` and settles each policy independently.
- `src/farmbench/tools/registry/insurance.ts` (lines 346-359) enforces only unique
  `policyId`; `src/farmbench/engine/state/invariants-insurance.ts` has no count or
  per-crop cap.
- `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` (lines 371-404)
  computes the same farm-level harvested bushels / planted acres for every policy, so N
  policies on one crop each receive the full shortfall multiplied by their own
  `insuredAcres`.
- Arithmetic: ten 40-acre corn policies at 80% with a 64 bu/ac shortfall at 475c/bu pay
  `10 × 64 × 475 × 40 = 12,160,000c`, for ten premiums of ~26,728c farmer-paid.

**Fix.** Enforce one active crop policy per crop per coverage year in
`enroll_insurance` (refuse a second with `ALREADY_FILED`/`PRECONDITION_FAILED`), or
aggregate same-crop policies into one indemnity and allocate it across policies. Add a
crop-year settlement once key in `insuranceSettlementNight` as a second guard.

**Regression scenarios.**
- Positive: a second `enroll_insurance` for `corn` in the same year is refused, and the
  terminal indemnity equals one policy's amount.
- Negative: a soybean policy still settles beside the corn policy, and cancel/renew still
  work on the single policy.

### F16-05 - Prevented planting pays, then the same acres can be planted and harvested

**Evidence (source-verified).**
- `claim_prevented_planting` schedules the payment with `dueDay: state.clock.day`
  (`insurance.ts:889-898`).
- `settlementSweepsNight` pays it the same Night (`engine/finance/lending-night.ts:113` →
  `insurance-engine.ts#settleDuePreventedPlanting:654-800`).
- The `pp_claimed:`, `pp_acres:`, `pp_policy:` and `pp_paid:` funds keys are read only in
  `insurance.ts` and `insurance-engine.ts` (grep over `src/farmbench`). No planting or
  work-order path reads them, so the crop can be planted the next day.
- `insuranceSettlementNight` settles a crop indemnity independently, and
  `disasterRecoveryRoomCents` (`insurance-night.ts:141-175`) counts aid filings and settled
  policies but never prevented-planting payments.
- The settlement re-check (`preventedPlantingAcresBlock`) only protects the interval
  between filing and the same-day Night; the comment at `insurance-engine.ts:582-586`
  assumes later planting drops the item, which cannot happen after it is paid.

**Fix.** Persist a prevented-planting marker that planting/work-order creation reads and
refuses (or that triggers a clawback at year-end settlement) for the claimed crop and
year; include prevented-planting cents in the shared event recovery accounting; consider
settling prevented planting only after the planting window closes.

**Regression scenarios.**
- Positive: after a PP payment, `plant_field` on the claimed crop is refused with
  `PRECONDITION_FAILED` (or the year-end settlement claws the payment back), and PP plus a
  crop indemnity cannot both pay on one event.
- Negative: prevented planting on truly unplanted acres still pays, and planting a
  different crop remains allowed.

---

## High

### F16-06 - Non-crop insurance pays repeated contained incidents with no aggregate limit

**Evidence (source-verified).**
- `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents` (lines 626-694)
  prices an incident as `lossPerDay × max(1, elapsedDays)` with no check of the
  incident's `status` or containment.
- `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (lines 1547-1564) dedupes
  only per `policyId + incident reference + year`; there is no annual aggregate and the
  insured asset is never written down.
- `open_incident` is free and allows 12 retained incidents
  (`engine/emergency-response.ts#MAX_INCIDENTS`); completing all playbook actions marks an
  incident `contained` and stops its Night losses, but the incident record stays and still
  backs a claim.
- Arithmetic: twelve contained barn-fire incidents at 10 elapsed days pay up to
  `12 × 450,000 = 5,400,000c` for `12 × 7,500 = 90,000c` of response costs, on one
  structure policy whose premium is ~1.5% of the sum insured.

**Fix.** Require an open/escalated incident (or scale the claim by uncontained loss) in
`deriveNonCropLossCents`; add a per-policy annual aggregate cap keyed by policy-year and
enforce it in `claimPayoutCents`; post the asset write-down with the claim so the loss
cannot be recovered twice.

**Regression scenarios.**
- Positive: a contained incident yields zero or a containment-scaled payout, and a second
  claim after the annual cap is exhausted returns `CLAIM_DENIED`.
- Negative: an open unmitigated incident still pays within coinsurance and deductible, and
  one claim per incident still settles once.

### F16-07 - The day-15 compliance filing silently voids crop coverage sold through day 74

**Evidence (source-verified).**
- `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` (entry at
  line 65) sets `insurance_sales_closing` `dueDay: 15` with
  `missedOutcome: 'coverage_reduced_or_voided'`.
- `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` (lines 1181-1200) and
  `insurance-night.ts:326-358` void every positive indemnity when that filing is missing
  or late.
- `enroll_insurance` accepts enrollment until `RMA_INSURANCE_DEADLINES.salesClosingDay`
  (74) (`insurance.ts:329-339`).
- The observation's named deadline points at day 74 and `enroll_insurance`
  (`observe-alerts.ts:705-712`); the day-15 filing is only visible in the compliance
  requirement list (`complianceRequirements`), with enabling tool `file_report`.
- Tests must seed `filed:insurance_sales_closing:10` for indemnities
  (`tests/unit/engine/insurance-claims.test.ts:267`, `:329`), confirming the filing is
  load-bearing.

**Fix.** Align the compliance due day with the RMA sales-closing authority (or record the
filing automatically at enrollment when it is before the RMA deadline), publish it as a
named deadline with enabling tool `file_report`, and only void when a policy existed at
the due day.

**Regression scenarios.**
- Positive: enroll on day 50 after filing on day 50 (or with the due day moved to 74) and
  the year-end indemnity pays.
- Negative: a missing acreage report still voids coverage, and a filing after the aligned deadline is still late.

### F16-08 - The appeal recovery path cannot complete in a 365-day attempt

**Evidence (source-verified).**
- Denial notices (`INSURANCE_CLAIM_DENIED`) and blocked notices are written only by
  `insuranceSettlementNight` (`insurance-night.ts:35-59`, `:326-388`), on day 365 Night.
- `appeal_insurance_denial` requires such a denial (`insurance.ts:968-1007`) and measures
  the 60-day window from the loss day (`insurance-engine.ts#insuranceAppealDecision:815-816`,
  fed at `insurance.ts:1014-1016`).
- A 365-day attempt has no interactive phase after the day-365 Night (horizon clamp,
  `dispatcher.ts:1397-1425`), so the denial can never be appealed in-horizon; for any loss
  reported before ~day 305 the window was already closed anyway.

**Fix.** Emit the denial when the claim is blocked (e.g., at report time for a late notice,
or after the adjuster hold clears) so an appeal can be filed in-season; alternatively
measure the window from the denial day. Keep the existing 60-day and evidence gates.

**Regression scenarios.**
- Positive: a late claim reported on day 100 produces a denial and can be appealed on day 110.
- Negative: an appeal past 60 days from loss is still refused, and an already-granted appeal is still refused.

---

## Medium

### F16-09 - Crop-loss notice timeliness is caller-anchored

**Evidence (source-verified).** `insurance.ts:504-512` takes `lossDay` from the caller
(default today) and only prefers a persisted day when a claim already exists;
`:556-566` checks only that it is not in the future. `reportCropLossNotice`
(`insurance-engine.ts:1068-1114`) then measures the 72-hour window from that value. No
event, stand-failure stamp or harvest record is cross-checked.

**Fix.** Derive or bound `lossDay` from recorded evidence (active event window, stand
failure stamp, harvest log) and mark it late otherwise; accept a caller day only as a
narrowing hint.

**Regression scenarios.**
- Positive: reporting today against a failure recorded 20 days ago is recorded late (`INSURANCE_CLAIM_LATE`).
- Negative: a genuine same-day loss still records timely.

### F16-10 - Legitimate total-loss and prevented-planting years are settled as fraud

**Evidence (source-verified).** `insurance-night.ts:218-239` settles zero and emits
`INSURANCE_FRAUD` whenever `plantedAcres <= 0`; `:241-308` emits `INSURANCE_FRAUD` and a
25%-premium fine whenever `insuredAcres > plantedAcres × 1.05`. A prevented-planting year
has no planted crop by definition, and a failed stand that was terminated or replaced
also leaves no stand or harvest log for the insured crop.

**Fix.** Exempt policies with a valid prevented-planting payment or covered claim from the
fraud branch; derive planted acres from claim/field history as well as standing crop and
harvest; keep "nothing planted" (no indemnity) distinct from over-insurance (fraud), and
never fine a policy with a covered claim.

**Regression scenarios.**
- Positive: a prevented-planting year with a claim settles without an `INSURANCE_FRAUD` notice, and a terminated failed stand with a valid claim is not zeroed.
- Negative: a policy bought on paper with no crop and no claim still gets no indemnity, and genuine over-insurance still produces the fraud finding.

### F16-11 - Disaster prerequisites accept any policy record as "active insurance"

**Evidence (source-verified).** `src/farmbench/tools/registry/disaster-aid.ts#disasterProgramPrerequisites`
(lines 45-70) checks `(state.insurance?.policies ?? []).length === 0` at line 62. A
cancelled policy, or a zero-acre policy (allowed by `insurance.ts:320-327`, premium 0,
never billed, so `premiumBilledYearIndex` is never set) satisfies it. The lender insurance
covenant uses `insurance-engine.ts#cropPolicyActiveFor`, which also admits a zero-acre
policy before day 227.

**Fix.** Use `cropPolicyActiveFor(state)` (current coverage year, positive acres, not
cancelled, premium billed if past due) for the disaster prerequisite and the covenant;
reject zero-acre policies at enrollment.

**Regression scenarios.**
- Positive: a cancelled or zero-acre policy no longer satisfies the prerequisite (`DISASTER_PREREQUISITE_MISSING`).
- Negative: a real active policy still satisfies it, including one enrolled before premium billing.

### F16-12 - `replant_squeeze.replant_field` replants without replacement seed

**Evidence (source-verified).** `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
(lines 219-255) decrements `seed-replant-` lots only when one exists; the replant (stand
reset to `planted`, quality/productivity factors) is applied either way.

**Fix.** Require a positive `seed-replant-<crop>` lot of `REPLANT_SEED_UNITS` before the
replant, else return `PRECONDITION_FAILED` with the `order_seed` action as the enabling
step.

**Regression scenarios.**
- Positive: `replant_field` without ordered seed is refused; with seed the lot is decremented by exactly `REPLANT_SEED_UNITS`.
- Negative: `order_seed` then `replant_field` still works, and another crop's seed lot is not consumed.

---

## Low

### F16-13 - The RMA producer premium is subsidised a second time at billing

**Evidence (source-verified).** `calibrated-finance.ts:139-144` names
`producerPremiumCentsPerAcre`; `insurance.ts:386-390` stores
`rmaInsurancePremiumCents` as `premiumCents`; `insurance-night.ts:82-85` bills
`insuranceSubsidyCents(premiumCents, subsidyPct)`. The current behavior is pinned by
`tests/unit/engine/insurance-night-wiring.test.ts:156-187`.

**Fix.** Either bill `policy.premiumCents` directly (if it is the producer share) or store
the gross premium and keep the subsidy split; rename the profile field if the producer
share is intended.

**Regression scenarios.**
- Positive: the Night charge equals the published producer premium for the coverage level.
- Negative: a zero subsidy still bills the full premium and the insurance account reconciles.

### F16-14 - Incident alerts publish a deadline day without its year

**Evidence (source-verified).** `engine/emergency-response.ts#incidentAlerts` line 760
uses `incident.openedDay + profile.deadlineDays`, while `advanceIncidentsNight` correctly
uses absolute days (`:629`, `:646-647`). An incident opened on day 360 of year 0 shows a
deadline of day 361 in year 1.

**Fix.** Compute the deadline on the absolute-day coordinate and convert back to
year/day in the alert.

**Regression scenarios.**
- Positive: a year-crossing incident reports the correct year/day.
- Negative: same-year incidents are unchanged.

### F16-15 - `arm_disaster_campaign` stages any catalog event for free

**Evidence (source-verified).** `src/farmbench/tools/registry/events.ts:243-364`: the
`eventId` branch calls `armCatalogEvent` (`engine/events.ts:358-411`), which posts no
ledger entry, while the description promises a retainer and the campaign branch does
charge one. A staged flood is a guaranteed prevented-planting event.

**Fix.** Charge the published retainer for the `eventId` branch, or state explicitly that
staging is free and limit it to non-claim events; persist an arming marker so it cannot be
re-armed.

**Regression scenarios.**
- Positive: arming a flood for a prevented-planting claim costs the retainer and a second arm is refused.
- Negative: natural events and the compound-campaign branch are unchanged.

### F16-16 - `get_insurance_status` contradicts the APH derivation it reports beside

**Evidence (source-verified).** `src/farmbench/tools/registry/observe.ts:1267-1294`
publishes `note: 'APH is the catalog crop profile constant; no multi-year production
history is modeled'` and always `aphHistory: []`, while
`insurance.ts:360-403` derives APH from harvest history at ≥4 years and stamps
`aphHistoryYears`.

**Fix.** Publish `policy.aphHistoryYears` and choose the note/source per policy.

**Regression scenarios.**
- Positive: a multi-year run reports the history years and a `harvest_history` source.
- Negative: a first-year policy still reports the profile APH.

### F16-17 - The `apply_grant` disaster branch skips the shared recovery cap without an event id

**Evidence (source-verified).** `src/farmbench/tools/registry/programs.ts:613-629`
enforces the cap only when `eventId !== ''`, and `:730-735` stamps the recovery key only
for an event. The currently reachable zero-rate disaster programs (`livestock_indemnity`,
`bee_disaster`) return `RATES_PENDING` with no payment, so there is no cash impact today -
but the cap would not bind if a rate were ever published.

**Fix.** Always resolve and enforce the recovery key (event id or the farm default) and always stamp the paid amount.

**Regression scenarios.**
- Positive: a second no-event disaster claim is refused once the cap is exhausted.
- Negative: a first claim under the cap still pays.
