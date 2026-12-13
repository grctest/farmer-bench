# Findings and fixes - risk-first / insurance farmer

Counts: **High 1, Medium 2, Low 1**. No Critical (no money mint or harness
crash) was established in source.

---

## INS-01 (High) - Coverage-voiding sales-closing filing is due before enrollment closes

**Evidence class:** source-verified.

- `COMPLIANCE_FILING_REQUIREMENTS` sets `insurance_sales_closing` due day
  **15** with missed outcome `coverage_reduced_or_voided`
  (`src/farmbench/engine/compliance-system.ts:65-73`).
- `enroll_insurance` accepts enrollment until the RMA sales-closing day
  **74** (`src/farmbench/engine/calibrated-finance.ts:216-225`;
  `src/farmbench/tools/registry/insurance.ts:290-330`) and does not record the
  sales-closing filing.
- Year-end settlement voids the indemnity when that filing is missing or late
  (`COVERAGE_VOIDING_FILING_IDS`, `src/farmbench/engine/insurance-engine.ts:1188-1226`;
  applied at `src/farmbench/engine/finance/insurance-night.ts:277-309`).
- The premium is still billed on its due day
  (`insurance-night.ts:56-128`), and a late filing cannot cure the void
  because `complianceFiledDay > dueDay` is still a void.

So any enrollment after day 15 (legal until day 74) buys coverage that can
never pay, while the premium is charged. Filed on time, the same policy works.

**Fix:** make one calendar authority. Either set the compliance due day to the
RMA sales-closing day, or have `enroll_insurance` record
`filed:insurance_sales_closing:<day>` (through the compliance helper) when it
accepts a policy, and refuse enrollment after the filing deadline. Keep the
void rule as is.

**Positive regression:** enroll on day 20 and settle at day 365 with a
shortfall - the indemnity pays (or enrollment was refused at day 20).
**Negative regression:** a policy enrolled before day 15 but with no
sales-closing filing still settles zero and emits `INSURANCE_COVERAGE_VOID`.

---

## INS-02 (Medium) - Crop-loss day is a caller hint, not state evidence

**Evidence class:** source-verified.

`report_crop_loss` takes `lossDay` from the caller when no earlier claim
notice exists (`src/farmbench/tools/registry/insurance.ts:520-560`) and
`reportCropLossNotice` measures the 72-hour window from it
(`src/farmbench/engine/insurance-engine.ts:1095-1141`,
`CROP_CLAIM_NOTICE_DAYS = 3` at 1030). No persisted event day, harvest date or
incident anchors the loss, so a late claim can be made timely by naming a
recent day.

**Fix:** derive the loss day from persisted evidence (the earliest of an
active insured-event day, the harvest-log day for the crop, or an incident
day) and echo a caller value as ignored; keep the notice check unchanged.

**Positive regression:** a loss reported 10 days after the harvest day is
recorded late regardless of the supplied `lossDay`.
**Negative regression:** a report inside 3 days of the derived loss day is
timely and reaches the adjuster hold.

---

## INS-03 (Medium) - Appeal window and denial lookup disagree across the year boundary

**Evidence class:** source-verified.

`insuranceAppealDecision` sets the deadline at `lossDay + 60`
(`src/farmbench/engine/insurance-engine.ts:830-880`), while
`findInsuranceClaimDenial` only matches denials with
`denial.yearIndex === state.clock.yearIndex`
(`insurance-engine.ts:968-1015`) and the appeal tool passes the current year
(`tools/registry/insurance.ts:948-1030`). A denial issued at day-365 settlement
is therefore unreachable once the year turns, even inside its 60-day window;
and a denial issued more than 60 days after the loss day is born past its
deadline. Appeals do pay once when granted
(`#insuranceAppealAlreadyGranted`, 1018-1028).

**Fix:** key the appeal deadline to the denial day (the tool already receives
`denialDay` for audit) and let the denial lookup search the prior year (or any
persisted denial for the policy) within the window.

**Positive regression:** a day-365 denial can be appealed on day 10 of the next
year and pays once if evidence is complete.
**Negative regression:** a second appeal for the same denial returns
`APPEAL_DENIED already_appealed`, and an appeal 61 days after the denial is
refused as late.

---

## F16-02 (Low, preserved) - Incident alert omits loss count and next deadline

**Evidence class:** source-verified.

Current status is narrower than the prior report: `advanceIncidentsNight`
charges one loss per deadline (up to `MAX_UNMITIGATED_LOSSES = 4`) and persists
`lossCount`, `lastLossDay` and `lossDeadlineKeys`
(`src/farmbench/engine/emergency-response.ts:607-731`), and
`get_incident_status` returns the raw records
(`tools/registry/emergency-response.ts:100-120`). But `incidentAlerts` only
reports `openedDay + deadlineDays` and the remaining actions
(`emergency-response.ts:734-760`), so an agent reading alerts alone cannot see
how many losses were charged or when the next one lands.

**Fix:** add `lossCount`, `lastLossDay` and `nextLossDay` to the alert payload,
and advance `deadlineDay` after each charge.

**Positive regression:** after one escalated loss the alert shows
`lossCount: 1` and the next deadline.
**Negative regression:** a contained incident raises no loss alert.

---

## Verified strengths (no finding)

- Claim documents are state-derived (F16-01 re-verified):
  `claimDocumentsFiledForCrop` requires a filed acreage report and a
  proof-of-loss document.
- Non-crop policies keep a lapsed policy lapsed across the year reset
  (`nonCropLapsedYear`, `policyActive` year context).
- Disaster aid verifies documents and loss figures against a state-backed
  filing and a shared pool (`evaluateDisasterAid`).
- Incident playbook actions and unmitigated losses are once-keyed in the
  journal (`incidentResponseOnceKey`, `incidentLossOnceKey`).
- Premium billing, indemnity, prevented planting, appeals and non-crop claims
  each have a persisted once marker.
