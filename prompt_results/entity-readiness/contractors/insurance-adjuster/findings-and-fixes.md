# Findings and fixes — insurance adjuster

Ranked Critical / High / Medium / Low. All findings source-verified; no runtime
probe was performed. Counts: **Critical 0 · High 3 · Medium 3 · Low 2** (after the
enhancement pass; originally Critical 0 · High 2 · Medium 2 · Low 2).

---

## INS-1 (High, source-verified) — Claim timing is caller-controlled, so a late loss can be backdated into the notice window

**File / symbol:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`report_crop_loss` `410-472`, `claim_non_crop_loss` `1166-1220`,
`get_non_crop_insurance` `920-934`), `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`
(`799-845`).

**Why:** `lossDay` comes from the caller (`numberArg(input,'lossDay',currentDay)`)
and is only required to be `1..currentDay`. `reportedDay` is forced to today,
then timeliness is computed as `reportedDay − lossDay <= 3`. No independent
record of when the loss occurred is consulted. An agent with a 30-day-old loss
can pass `lossDay = today` and receive `INSURANCE_CLAIM_FILED` with a cleared
hold. The non-crop path has the same shape against its 30-day window.

Re-verified: `insurance.ts:410-421` (caller `lossDay`; only a persisted
same-year claim day overrides it), `insurance.ts:462-472` (`lossDay <= currentDay` only),
`insurance.ts:1166-1220` (non-crop: same caller-controlled day against
`CLAIM_NOTICE_DAYS = 30`, `non-crop-insurance.ts:100`), `insurance-engine.ts:827-833`
(source-verified).

**Fix assessment: Needs improvement.** The fix names evidence sources that do not
exist for an in-season crop loss: there is no incident record for crops, the
harvest log only exists after harvest, and an event exists only for weather
events. As written it would reject every loss without a logged event.

**Improved fix:** derive `lossDay` as the earliest of (a) the start day of a
qualifying active event on the farm, (b) the harvest-log entry day for the crop,
(c) the day a damaged lot was received into inventory; accept a caller hint only
when it is not later than that evidence; when no evidence exists, either reject
with a specific `NO_LOSS_EVIDENCE` code or mark `claimNoticeMet = false` (never
timely). Mirror the same rule on the non-crop path, where an incident/event
reference already exists (`resolveNonCropLoss`) but is not used to bound the
notice window. Regression scenarios as originally written remain valid.

---

## INS-2 (High, source-verified; scope corrected and extended) — Appeal window is anchored on the loss day, and a settlement denial cannot be found after the year boundary, so an appeal is unreachable

**File / symbol:** `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision`
(`565-566`), `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`appeal_insurance_denial`, `813-825`), `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial`
(`691-738`).

**Why:** `deadlineDay = lossDay + windowDays`. The tool passes
`lossDay: denial.yearIndex*365 + denial.lossDay` and never passes `denialDay`,
although the function accepts `denialDay` (`568`). Denial notices are written by
year-end settlement (`finance/insurance-night.ts:322-337`), i.e. day 365. For a
loss before day ~305 the 60-day window has already elapsed when the denial
exists, so `insuranceAppealDecision` always returns `late` and `accepted` is
unreachable. This contradicts the advertised 60-day appeal/evidence window.

Corrected: the tool *now* passes `denialDay: denial.yearIndex * 365 + denial.day`
(`insurance.ts:817`), so the "tool never passes denialDay" half is stale. The
engine still ignores it: `insurance-engine.ts:566` computes
`deadlineDay = input.lossDay + windowDays` and only echoes `denialDay` into the
result (`567-568`). Extended scope: because `findInsuranceClaimDenial` filters
denials by the *current* `yearIndex` (`699`, `709`) and the only denial is
written at day-365 Night, the first interactive day after a denial is day 1 of
the next year, where the denial is no longer found at all: the appeal returns
`APPEAL_DENIED`/`no_denial`, so even `late` is unreachable, not only `accepted`
(source-verified).

**Fix assessment: Already half implemented / needs improvement.** Passing
`denialDay` from the tool is done; the engine change and the cross-year lookup
are not.

**Improved fix:** in `insuranceAppealDecision`, compute
`deadlineDay = (input.denialDay ?? input.lossDay) + windowDays`; in
`findInsuranceClaimDenial` (or the tool), allow a denial from the previous crop
year (match `denial.yearIndex` against the denial, not the current clock, and
pass it explicitly). Also record the granted appeal on the policy
(`settledCents`/a paid marker) so `insuredRecoveryCentsForEvent`
(`disaster-aid.ts:165-191`) does not miss the recovery and overpay disaster aid.
Positive regression: loss day 200, denial day 365, appeal day 5 of the next year
with documents → `accepted`. Negative regression: appeal on denial day + 61 →
`late`; a second appeal → `already_appealed`.

---

## INS-3 (Medium, source-verified) — Prevented-planting claim does not enforce the final planting day or that the crop was not planted

**File / symbol:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`claim_prevented_planting`, `602-748`).

**Why:** the gate checks event membership/active window, policy coverage at the
event start, acreage report and acre bounds (`616-690`). It returns
`finalPlantingDay` (`738`) but never rejects an event after it, and never checks
whether the crop was actually planted. `preventedPlantingCentsForCrop` then pays
the 55/60% factor (`insurance-engine.ts:304-314`).

Re-verified (source-verified): `insurance.ts:616-631` (active event),
`633-649` (coverage at event start), `654-665` (acreage report), `666-676`
(per-claim acre bounds), `738` (`finalPlantingDay` returned, never enforced),
`insurance-engine.ts:304-314` (payout factor). Severity kept at Medium: the
missing gates are a partial mechanic and a compliance gap, but the full
double-recovery consequence is tracked separately as NEW-01.

**Fix assessment: Valid as written** for the final-planting and planted-status
gates (check `state.fields[].cropStand` and `state.harvestLog` for the crop and
year). It does not address cumulative acreage across events; see NEW-01.

---

## INS-4 (Medium, source-verified) — Re-reporting a crop loss on a later day extends the adjuster hold and duplicates the notice

**File / symbol:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`report_crop_loss`, `489-568`), `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`
(`835-844`).

**Why:** de-duplication uses a notice id embedding `reportedDay`
(`insurance.ts:490-506`). A second call on another day overwrites
`claimReportedDay` and `adjusterHoldUntilDay = reportedDay + 7` and appends
another `INSURANCE_CLAIM_FILED/LATE` notice. The hold can be pushed later
indefinitely, delaying readiness.

Re-verified: `insurance.ts:489-506` (notice id per reported day), `542-568`
(policy replaced, new notice appended), `insurance-engine.ts:835-844`
(`claimReportedDay` and hold overwritten). One precision: `claimLossDay` is now
preserved on re-report (`insurance.ts:413-421`); the overwrite is limited to
the reported day, the hold and the documents flag (source-verified).

**Fix assessment: Valid as written.** Return `ALREADY_FILED` when
`policy.claimYearIndex === yearIndex`, keeping the original hold; a new
policy-year claim must still create a new hold.

---

## INS-5 (Low, source-verified) — Two deadline sources disagree with the documented days

**File / symbol:** `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`
(`197-201`) vs `RMA_INSURANCE_DEADLINES` (`51-56`) / `RMA_DEADLINES`
(`calibrated-finance.ts:216-225`).

**Why:** defaults are sales-closing 15, acreage 137, premium 200; the catalog
passed by `enroll_insurance` is 74/196/227 (Dec-10 344). The prompt/design text
cites 15/137/200. Enrolled policies therefore close ~59 days later than the
documented date.

Re-verified: `insurance-engine.ts:197-201` (legacy defaults), `51-56`
(RMA_INSURANCE_DEADLINES), `calibrated-finance.ts:216-225` (74/196/227/344),
`tools/registry/insurance.ts:314` (enrolled policies get the catalog deadlines)
(source-verified). The legacy defaults have no tool caller today
(`createInsurancePolicy` is called only at `insurance.ts:293`), so this stays
Low.

**Fix assessment: Valid as written.**

---

## INS-6 (Low, source-verified) — Late-notice code naming and named-adjuster documentation drift

**File / symbol:** `src/farmbench/tools/registry/insurance.ts` (`559-571`),
`src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` (`66-89`),
`src/farmbench/tools/registry/observe.ts` (`1254`).

**Why:** the emitted code is `INSURANCE_CLAIM_LATE`, while the design text says
`CLAIM_LATE`. The design text also says there is no named adjuster person, but
`INSURANCE_ADJUSTER_SERVICE.namedAdjuster` now names "Dale Ringwald" and is
surfaced by `get_insurance_status`. The descriptor is not a bookable provider
and is standing-neutral.

Re-verified: `insurance.ts:559-571` (emits `INSURANCE_CLAIM_LATE`),
`tool-codes.ts:185,270` (`CLAIM_LATE`/`INSURANCE_CLAIM_LATE` both declared;
`CLAIM_LATE` has no emitter in `src/farmbench`), `insurance-engine.ts:66-89`
(named adjuster, `standingNeutral: true`), `observe.ts:1254`
(`adjusterService: INSURANCE_ADJUSTER_SERVICE`) (source-verified).

**Fix assessment: Valid as written.**

---

## New findings (enhancement pass)

## NEW-01 (High, source-verified) — Prevented-planting indemnity pays once per event, so two events (or an event plus a crop-loss claim) can recover the same acres twice

**File / symbol:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`claim_prevented_planting`, `666-706`), `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey`
(`438-444`), `#settleDuePreventedPlanting` (`447-550`),
`src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`
(`268-366`).

**Why:** the claim key is `pp_claim:<policy>:<event>:<year>`
(`insurance-engine.ts:438-444`) and the only acre bound is per claim
(`acres > report.filedAcres || acres > policy.insuredAcres`,
`insurance.ts:666-676`). Nothing tracks acres already paid this year, so a
flood claim and a drought claim can each pay 55/60% of the guarantee on the same
`insuredAcres`, and the crop-loss indemnity at settlement
(`insurance-night.ts:268-366`) is computed independently of any
prevented-planting payment. With an active event, a planted and harvested crop
can collect both the PP indemnity and the harvest-shortfall indemnity.
Bounded by `insuredAcres × guarantee × factor` per event; requires a qualifying
active event, a filed acreage report and an insured policy, so it is graded High
(economically exploitable) rather than a universal Critical mint.

**Fix:** persist cumulative prevented-planting acres per policy-year and reject a
claim that would exceed `policy.insuredAcres` or `report.filedAcres`; make
prevented planting exclusive with the crop-loss claim on the same policy-year
(or subtract PP-paid acres from the settlement base).

**Positive regression:** two active events, 100 insured acres → only one PP
indemnity pays; the second claim is rejected with a specific code naming the
already-consumed acres.

**Negative regression:** one event, unplanted crop, valid policy → scheduled and
paid exactly once (the existing dedupe still works).

## NEW-02 (Medium, source-verified) — `insurance_maintained` covenant fails after the premium due day even when the premium was paid

**File / symbol:** `src/farmbench/engine/insurance-engine.ts#cropPolicyActiveFor`
(`31-48`), consumed by `src/farmbench/engine/lender.ts#cropPolicyActiveFor`
(`956`), premium billing `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`
(`56-128`).

**Why:** the active-policy filter requires `state.clock.day <= policy.premiumDueDay`
(`insurance-engine.ts:40`). The premium is billed automatically on day 227
(`insurance-night.ts:66-74`) and coverage continues through the crop year, but
from day 228 to day 365 a paid, in-force policy no longer satisfies the lender's
`insurance_maintained` covenant (`lender.ts:956`), so the covenant breaches in
late season with valid insurance. The predicate should test that the year's
premium was billed/paid (`premiumBilledYearIndex === yearIndex`), not that the
calendar is before the due day.

**Fix:** replace the `day <= premiumDueDay` condition with a paid-for-this-year
check (or drop it; `settledYear` and `cropPolicyCoversDay` already exclude
lapsed/settled/wrong-crop policies).

**Positive regression:** a policy whose premium was billed on day 227 still
satisfies `insurance_maintained` on day 300.

**Negative regression:** a policy with no premium billed for the current year
still fails the covenant, and a cancelled policy never satisfies it.

---

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| INS-1 | Confirmed | Evidence and scope re-verified; fix improved (no evidence source exists for a plain in-season loss). |
| INS-2 | Corrected | Tool now passes `denialDay`; engine still anchors on `lossDay`. Extended: denial is unfindable after the year boundary. |
| INS-3 | Confirmed | Severity kept Medium; the double-recovery consequence is NEW-01. |
| INS-4 | Confirmed | `claimLossDay` is preserved; hold/reported-day overwrite confirmed. |
| INS-5 | Confirmed | Defaults at `197-201`; no tool caller uses them. |
| INS-6 | Confirmed | `CLAIM_LATE` is declared but never emitted. |
| NEW-01 | New | Prevented-planting pays per event; no cumulative acre or claim exclusivity. |
| NEW-02 | New | `insurance_maintained` covenant drops after the premium due day. |

Counts: confirmed 4 · corrected 2 · invalidated 0 · new 2. No finding was
invalidated. Evidence classes: all source-verified; nothing runtime-probed;
no committed-artifact or historical evidence used to establish current status.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PP-GATE` - Prevented planting requires unplanted/unharvested acres, capped and re-checked. Source: `tools/registry/insurance.ts; engine/insurance-engine.ts`. Test: `tests/unit/engine/enh-prevented-planting.test.ts`.
- `FIX-NONCROP-INS` - Non-crop loss day and total-loss evidence are state-derived. Source: `tools/registry/insurance.ts; engine/non-crop-insurance.ts`. Test: `tests/unit/engine/enh-noncrop-insurance.test.ts`.
- `FIX-DISASTER-DAYS` - Disaster notice window and loss day use the persisted clock. Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`. Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
