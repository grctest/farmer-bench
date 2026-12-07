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
- **Exact fix:** always run the obligation sweep from persisted clock state (treat a
  missing seam as empty filings/PPE/obligations), and materialize
  `labourCompliance` when the first obligation is charged. Keep the early return only for
  a genuinely disabled ruleset flag.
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
- **Exact fix:** either accrue the incremental daily penalty against the existing
  obligation record (update `chargedCents`) or reword the notice to state the charge is a
  one-time annual assessment.
- **Positive regression:** with accrual, the charged amount after 10 more late days equals
  `min(cap, 10 * dailyPenalty)` above the first charge.
- **Negative regression:** a timely filing is never charged and no notice is posted.
