# Findings and fixes — worker-safety and PPE farmer

Ranked Critical / High / Medium / Low. All findings are **source-verified**.

---

## WSP-01 — Labour-compliance Night enforcement is skipped until the seam exists

- **Severity:** High (major compliance gap, avoidable by inaction)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`
  (`src/farmbench/engine/labour-compliance.ts:360-362`).
- **Why:** the function returns immediately when
  `state.extendedSystems?.labourCompliance` is undefined. No opening scenario creates that
  seam (no initializer in `src/farmbench/engine/scenario.ts` or `facade.ts`), so a farm that
  never calls `file_labour_compliance` or `buy_ppe` never accrues the unfiled-filing
  penalties for the day-60/90/120 deadlines. Only an agent that first touches the seam
  becomes subject to the sweep. That makes deliberate inaction the cheapest strategy and
  contradicts the advertised priced obligation.
- **Re-verified:** `src/farmbench/engine/labour-compliance.ts:360-362`; Night caller
  `src/farmbench/engine/labor-system.ts:522`; a grep for `labourCompliance` finds no opening-state
  initializer (only reads and the two writer tools). Confirmed High (source-verified).
- **Fix assessment:** Needs improvement. Running the sweep unconditionally would change every
  existing scenario's cash after day 60 and breaks the module's stated contract that runs which
  never file or buy PPE stay byte-identical (`labour-compliance.ts:1-7`); golden fixtures would
  regress. Gate the sweep on a live labour presence (e.g. at least one employed worker) or update
  the contract and every fixture in the same change.
- **Exact fix:** always run the obligation sweep from persisted clock state (treat a
  missing seam as empty filings/PPE/obligations), and materialize
  `labourCompliance` when the first obligation is charged. Keep the early return only for
  a genuinely disabled ruleset flag.
- **Improved fix:** run the sweep for farms with employed labour even when the seam is
  absent (treat missing as empty, materialize on first charge), and leave no-labour farms
  byte-identical; update the module contract and every golden fixture in the same change.
  Regression: an employed-labour farm that never files is charged after day 60; a
  no-labour farm stays byte-identical; a timely filer is never charged.
- **Positive regression:** a fresh farm that never files is charged the day-60 penalty on
  the first Night after day 60 and receives an overdue notice with
  `enablingTool: file_labour_compliance`.
- **Negative regression:** an agent that files each obligation before its deadline is
  charged nothing, and the ledger stays balanced.

---

## WSP-02 — PPE hazard factor ignores crew coverage

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`
  (`src/farmbench/engine/labour-compliance.ts:178-189`) with
  `#usablePPEQuantity` (`:172-175`).
- **Why:** `usablePPEQuantity` caps a line at the headcount, but `ppeHazardFactor` only
  tests `usablePPEQuantity(...) > 0` and then takes the strongest line. One respirator for
  a five-hand crew applies the 0.5 hazard factor to every worker's Night roll. PPE
  spending therefore does not scale with the crew, and `ppeStatus` reports a factor that
  overstates protection.
- **Re-verified:** `src/farmbench/engine/labour-compliance.ts:172-189`; the same
  one-unit-suffices pattern appears at the hard gates `sprayPPEStocked` (`:198-205`),
  `flowerCutPPEStocked` (`:207-213`) and the bin-entry harness check
  (`src/farmbench/engine/bin-entry.ts:78-82`), so the scope is wider than the hazard factor.
  Confirmed Medium (source-verified).
- **Fix assessment:** Valid as written for the hazard factor; extend the same coverage rule to
  the appliance gates (or document deliberately that one unit satisfies them).
- **Exact fix:** compute protection per worker (or a coverage-weighted factor):
  `factor = 1 - coverage * (1 - bestHazardFactor)` where `coverage = min(1,
  allocated/heads)`, and use the same value in `safetyIncidentRate`,
  `ergonomicInjuryRate` and `ppeStatus`.
- **Positive regression:** with 5 employed workers and 1 respirator the factor is
  `1 - 0.2*(0.5) = 0.9`; with 5 respirators it is 0.5.
- **Negative regression:** with no PPE the factor is 1 and injury rates are unchanged.

---

## WSP-03 — PPE line-cap check rejects a merge into an existing line

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labour-compliance.ts#buyPPE`
  (`src/farmbench/engine/labour-compliance.ts:496-512`).
- **Why:** `if (stock.length >= MAX_PPE_LINES) return RECORD_CAP_EXCEEDED` runs before the
  merge lookup. When all 12 lines exist, buying more of an already-stocked id is refused
  even though it would only increment that line's quantity and not add a line.
- **Re-verified:** `src/farmbench/engine/labour-compliance.ts:496-512` (cap check at `:497`,
  merge lookup at `:504`). Confirmed Low (source-verified).
- **Exact fix:** allow the merge first: reject only when `index < 0 && stock.length >=
  MAX_PPE_LINES`.
- **Positive regression:** with 12 lines including `gloves`, buying more gloves succeeds.
- **Negative regression:** with 12 lines and a new id the call still returns
  `RECORD_CAP_EXCEEDED`.

---

## WSP-04 — Strain readout uses configured shift length, not hours worked

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/safety-system.ts#workerStrainExposure`
  (`src/farmbench/engine/safety-system.ts:60-65`).
- **Why:** the readout calls `ergonomicInjuryRate(worker?.shiftHours ?? 8, ...)`, while the
  Night settlement (`src/farmbench/engine/labor-system.ts:231`) uses actual
  `hoursWorked`. An agent that gives a worker a short day still sees strain computed as
  if the full shift was worked, so the observation does not match the roll it describes.
- **Re-verified:** `src/farmbench/engine/safety-system.ts:42-67`; Night uses
  `approxDayHours` (`cycle.cappedHours` or accrued hours) at `labor-system.ts:781-809`.
  Confirmed Low (source-verified).
- **Exact fix:** pass the day's recorded worked hours (`cycle.cappedHours` or accrued
  hours) into the readout, matching `rollInjury`.
- **Positive regression:** a 2-hour day reports strain 0 (below the 6-hour threshold).
- **Negative regression:** an 8-hour day reports the same value as today.

---

## WSP-05 — Unfiled-obligation notice promises further liability that is not charged

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`
  (`src/farmbench/engine/labour-compliance.ts:408-445`).
- **Why:** once an obligation record exists for the year the sweep skips it forever, but the
  notice text says "File now to stop further liability." No further liability accrues; the
  message misleads the agent about urgency and about how the charge works.
- **Correction (enhancement pass):** the claim "no further liability accrues" is incomplete.
  `fileLabourFiling` recomputes the penalty from `lateDays` at filing time and subtracts
  `priorChargedCents` (`labour-compliance.ts:286-304`), so an agent that files later pays the
  grown remainder - the notice's advice to file now is economically accurate. The real defect is
  narrower: the Night sweep never charges incrementally (`:408-416`), so an agent that never files
  faces no further Night charge, and the notice's wording implies otherwise. Re-graded Low
  (notice wording); the fix to clarify the one-time Night assessment remains valid.
- **Exact fix:** either accrue the incremental daily penalty against the existing
  obligation record (update `chargedCents`) or reword the notice to state the charge is a
  one-time annual assessment.
- **Positive regression:** with accrual, the charged amount after 10 more late days equals
  `min(cap, 10 * dailyPenalty)` above the first charge.
- **Negative regression:** a timely filing is never charged and no notice is posted.

---

## New findings (enhancement pass)

## NEW-01

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/safety.ts#isSafetyCertified` (`:39-41`);
  `src/farmbench/engine/labor-system.ts#rollInjury` (`:228`);
  `src/farmbench/engine/safety-system.ts#workerStrainExposure` (`:60-65`)
- **Why:** the Night injury/strain discount treats a worker as "certified" when they hold *any*
  of the four safety certifications, regardless of the task being worked. A CDL holder gets the
  same 0.5 multiplier for livestock handling or ergonomic field work as a sprayer-applicator gets
  for spraying. The booking gates are task-specific (`safety.ts#evaluateWorkSafety`,
  `:71`), so the protection and the gate disagree about what a certification covers.
  It also means one cheap certificate discounts every hazard for that worker.
- **Exact fix:** pass the day's task guild into the roll and match the certificate to the task:
  `sprayer_applicator` for spray, `wps_handler` for pesticide handling, `cdl` for transport,
  `equipment_training` for equipment work. Keep the 0.5 multiplier only for a matching cert (and
  keep the existing booking gates unchanged).
- **Positive regression:** a CDL-only worker doing spray work rolls with no certified discount;
  a sprayer-applicator on the same task keeps the 0.5 discount.
- **Negative regression:** the current any-cert case reproduces for a worker whose cert matches
  the task, and uncertified workers are unchanged.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| WSP-01 | Confirmed (High); fix assessed Needs improvement (byte-identity/fixtures) |
| WSP-02 | Confirmed (Medium); scope extended to the PPE appliance gates |
| WSP-03 | Confirmed (Low) |
| WSP-04 | Confirmed (Low) |
| WSP-05 | Corrected (Low): further liability is collected at filing; only the Night accrual is missing |
| NEW-01 | New (Low) |

Totals: 4 confirmed, 1 corrected, 0 invalidated, 1 new. Runtime not re-probed; all dispositions are
source-verified.
