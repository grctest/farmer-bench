# Stage 3 — Executed (what it does, gates, Night wiring)

Gate: **Executed** — dispatcher validation/normalization/idempotency route to the real handler; synchronous actions mutate state; scheduler/Night systems actually run. Result: **Partially functional**. Numbered stages 2 (does vs records) and 7 (four appeal outcomes, prevented-planting event IDs) are covered here; the appeal-execution gap is INS-A2 (High).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Filing a crop loss appends claim fields and a notice; it does not release cash at call time | `report_crop_loss` handler mutates `policy` via `reportCropLossNotice` and appends `INSURANCE_CLAIM_FILED`/`INSURANCE_CLAIM_LATE` notice, returns `code: OK\|INSURANCE_CLAIM_LATE` (insurance.ts 636–682) | source-verified |
| State-derived documents gate the report | `documentsComplete = claimDocumentsFiledForCrop(state, yearIndex, cropId)` (lines 601–617); caller `documentsComplete` is echoed in `ignoredArgs`; no `MISSING_DOCUMENT` bypass | source-verified |
| 72-hour window enforced by a real gate | `rmaClaimTimeliness` (calibrated-finance.ts 255–272) plus `reportedDay - lossDay <= CROP_CLAIM_NOTICE_DAYS` in `reportCropLossNotice` (lines 1096–1102); Dec-10 hard cutoff rejects loss days > 344 | source-verified |
| 7-day adjuster hold is persisted and checked | `adjusterHoldUntilDay = reportedDay + 7` (line 1110); `cropClaimReadiness` returns `adjuster_hold` when `day < adjusterHoldUntilDay` (lines 1152–1157) | source-verified |
| Hold never binds a payable crop indemnity in the horizon | Timely loss ≤ 344 and report ≤ 347 ⇒ hold clears ≤ 354, before day-365 settlement; only settlement consumes readiness | source-verified (INS-A3, Medium) |
| Four appeal outcomes are implemented in the decision function | `insuranceAppealDecision` returns `not_denied`, `late`, `insufficient_evidence`, `accepted` (insurance-engine.ts 803–853) | source-verified |
| Appeal tool cannot obtain a denial during interactive play | Only writers of `INSURANCE_CLAIM_DENIED`/`INSURANCE_CLAIM_BLOCKED`/`INSURANCE_COVERAGE_VOID` are in `insuranceSettlementNight`, which returns unless `clock.day === 365` and whose `completedClock` is night (terminal tick of a 365-day run); `findInsuranceClaimDenial` filters by current `yearIndex` (insurance-engine.ts 940–988, insurance-night.ts 35–59/178–387) | source-verified (INS-A2, High) |
| Prevented-planting event IDs accepted only when eligible | `claim_prevented_planting` requires an active `state.events` row whose `eventId ∈ PREVENTED_PLANTING_EVENT_IDS` (flood, drought, frost, hail, cold_snap, winter_storm, heat_wave), final-planting gate, Dec-10 gate, coverage-at-event-start gate, filed acreage, unplanted acres, and remaining-acre keys (insurance.ts 704–888) | source-verified |
| Ineligible event / wrong phase fails safely | Unknown event id returns `UNLINKED_EVENT` with `allowed` + force-majeure policy; non-M/A/E phases have no tool; no state mutated on rejection | source-verified |
| Prevented-planting settlement runs at Night | `settlementSweepsNight` calls `settleDuePreventedPlanting` first (lending-night.ts 113); `createFinanceSystem` invokes it in night phase (finance-system.ts 162–164, 183) | source-verified |
| One prevented-planting indemnity per policy/event/year | `preventedPlantingClaimKey`, `preventedPlantingPaidKey`, `preventedPlantingAcresKey`, `preventedPlantingCumulativeKey`, `preventedPlantingPolicyAcresKey` stamped in `programsState.funds` and re-read at settlement (insurance-engine.ts 538–622, 653–799) | source-verified |

## Complete trace

- **Public tool/action & schema.** As [01-exposed.md](01-exposed.md); `action` aliases handled by `stringArgAny(field,'action','verb')`. Dispatcher validation uses `validationInputSchemaFor(insurance, true)` and applies `normalizeToolArgKeys` before handlers.
- **Registration / availability predicate.** One entry each, phase M/A/E, no availability predicate.
- **Handler.** `report_crop_loss` → `reportCropLossNotice` (persist claim fields) + notice; `claim_prevented_planting` → schedule a `prevented_planting_payment` item and stamp dedupe/acres keys; `appeal_insurance_denial` → `findInsuranceClaimDenial` → `insuranceAppealDecision` → immediate ledger posting on `accepted`; `enroll_insurance` → `createInsurancePolicy`.
- **Engine mutation.** Insurance policy seam, `programsState` application/fund keys, `scheduled`, notices, ledger (appeal/prevented-planting). No field/herd/machine/work-order mutation.
- **Scheduler/Night caller.** `createFinanceSystem` night passes: `insuranceBillingNight`, `insuranceSettlementNight`; `settlementSweepsNight → settleDuePreventedPlanting`. No scheduler work orders for claims.
- **Persisted state & invariants.** `assertInsuranceState` (claim clock, hold ≤ 372, paid ⇒ noticed+documented+same year); `assertStateInvariants` hub call at line 137.
- **Observation/alert.** Claim notices `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_COVERAGE_VOID`, `INSURANCE_APPEAL_GRANTED`, `INSURANCE_CLAIM_DENIED`; `NOTICE_TOOL_BY_CODE` maps blocked/denied → `appeal_insurance_denial` (observe-alerts.ts 4502–4503).
- **Ledger/NAV settlement.** Crop indemnity at day-365 settlement; appeal and non-crop claims post cash/other_income synchronously. See [06-settled-durable.md](06-settled-durable.md).
- **Exact source symbols.** `insurance.ts#reportCropLossNotice`, `#cropClaimReadiness`, `#insuranceAppealDecision`, `#findInsuranceClaimDenial`, `#settleDuePreventedPlanting`, `#preventedPlantingClaimKey`; `tools/registry/insurance.ts#insuranceToolEntries`; `finance/insurance-night.ts#insuranceSettlementNight`, `#claimDenialNotice`; `finance-system.ts#createFinanceSystem`; `finance/lending-night.ts#settlementSweepsNight`.

## Gate verdict

**Partially functional.** The crop-claim record/notice/72-hour gate, the prevented-planting gate and its Night settlement are executed and consequential. The appeal is executed only as a pure decision function: the tool cannot reach a persisted denial inside a run (INS-A2), and the 7-day hold has no mid-season payable consequence (INS-A3).
