# Findings and fixes — insurance adjuster

Ranked Critical / High / Medium / Low. All findings source-verified; no runtime
probe was performed. Counts: **Critical 0 · High 2 · Medium 2 · Low 2**.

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

**Exact fix:** Derive `lossDay` from persisted evidence (harvest log entry,
recorded incident day, active event start, or the lot/asset record) and reject a
caller `lossDay` that is later than the earliest documented evidence day. Keep
the caller value only as a hint that is clamped downward.

**Positive regression:** an incident recorded on day 100, reported on day 140 →
`INSURANCE_CLAIM_LATE`, no indemnity; the same loss reported day 102 → `OK`.

**Negative regression:** caller passes `lossDay = 140` for the day-100 incident
→ rejected or clamped to 100, never marked timely.

---

## INS-2 (High, source-verified) — Appeal window is anchored on the loss day, making a successful appeal unreachable for most year-end denials

**File / symbol:** `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision`
(`565-566`), `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`appeal_insurance_denial`, `813-825`).

**Why:** `deadlineDay = lossDay + windowDays`. The tool passes
`lossDay: denial.yearIndex*365 + denial.lossDay` and never passes `denialDay`,
although the function accepts `denialDay` (`568`). Denial notices are written by
year-end settlement (`finance/insurance-night.ts:322-337`), i.e. day 365. For a
loss before day ~305 the 60-day window has already elapsed when the denial
exists, so `insuranceAppealDecision` always returns `late` and `accepted` is
unreachable. This contradicts the advertised 60-day appeal/evidence window.

**Exact fix:** Pass `denialDay: denial.yearIndex*365 + denial.day` from the tool
and compute `deadlineDay = (input.denialDay ?? input.lossDay) + windowDays`.

**Positive regression:** loss day 200, denial day 365, appeal day 370 with
documents → `insufficient_evidence` or `accepted`, never `late`.

**Negative regression:** appeal on day 430 → `late`.

---

## INS-3 (Medium, source-verified) — Prevented-planting claim does not enforce the final planting day or that the crop was not planted

**File / symbol:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`claim_prevented_planting`, `602-748`).

**Why:** the gate checks event membership/active window, policy coverage at the
event start, acreage report and acre bounds (`616-690`). It returns
`finalPlantingDay` (`738`) but never rejects an event after it, and never checks
whether the crop was actually planted. `preventedPlantingCentsForCrop` then pays
the 55/60% factor (`insurance-engine.ts:304-314`).

**Exact fix:** reject when `eventStart.day > policy.finalPlantingDay`, and when
the field/crop has a stand or harvest record for the year (no prevented
planting if it was planted).

**Positive regression:** event on day 150 with `finalPlantingDay = 140` →
`PRECONDITION_FAILED`; a planted crop → `PRECONDITION_FAILED`.

**Negative regression:** event on day 120, unplanted crop, valid policy →
scheduled and paid once.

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

**Exact fix:** if `policy.claimYearIndex === yearIndex`, return `ALREADY_FILED`
with the existing claim clock (or ignore the new `reportedDay`); only create the
hold on the first report.

**Positive regression:** second report on day+1 returns `ALREADY_FILED` and the
hold is unchanged.

**Negative regression:** a fresh policy-year claim still creates a new hold.

---

## INS-5 (Low, source-verified) — Two deadline sources disagree with the documented days

**File / symbol:** `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`
(`198-200`) vs `RMA_INSURANCE_DEADLINES` (`51-56`) / `RMA_DEADLINES`
(`calibrated-finance.ts:216-225`).

**Why:** defaults are sales-closing 15, acreage 137, premium 200; the catalog
passed by `enroll_insurance` is 74/196/227 (Dec-10 344). The prompt/design text
cites 15/137/200. Enrolled policies therefore close ~59 days later than the
documented date.

**Exact fix:** have `createInsurancePolicy` default from `RMA_DEADLINES` (single
source) and update the design text.

**Positive regression:** every policy carries 74/196/227/344 and the docs say so.

**Negative regression:** a policy is created with 15/137/200 while the tools use 74/196/227.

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

**Exact fix:** align the documented code name with the emitted one (or add a
documented alias), and update the design text to describe the named-adjuster
descriptor.

**Positive regression:** docs and `tool-codes.ts` agree with the emitted code.

**Negative regression:** a grep for `CLAIM_LATE` finds a documented but never
emitted code, while `INSURANCE_CLAIM_LATE` is emitted.
