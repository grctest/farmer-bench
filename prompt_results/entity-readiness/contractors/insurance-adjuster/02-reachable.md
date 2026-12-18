# Stage 2 — Reachable (best time, booking, capacity, cross-domain)

Gate: **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values. Result: **Pass**. Numbered stages 3 (best time), 5 (booking/lead time/capacity) and 9 (field/herd/machine/staff interaction) are covered here.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Insurance tools have no hidden domain or capacity gate | `insuranceToolEntries` entries carry no `available`/`prerequisite`; `availableToolsForState` (registry.ts 1054–1088) only applies phase, admission, livestock-only and external-labor filters; insurance tools are in none of those sets | source-verified |
| Enrollment idempotent by policy id | `enroll_insurance` default branch rejects a duplicate `policyId` with `ALREADY_FILED` (insurance.ts 346–359) | source-verified |
| Renewal idempotent and deadline-bounded | `action=renew` rejects `day > target.salesClosingDay` with `DEADLINE_PASSED` and `coverageYearIndex === current year` with `PRECONDITION_FAILED` (lines 252–275) | source-verified |
| Policy must be active/effective before a loss claim | `report_crop_loss` rejects `status==='cancelled'`, mismatched `coverageYearIndex`, and `lossDay < coverageStartDay`; engine also calls `cropPolicyCoversDay` in `reportCropLossNotice` (lines 1093–1095) | source-verified |
| Duplicate loss notice cannot double-file | Handler checks `claimYearIndex === yearIndex` (`ALREADY_FILED`) and a stable notice id `NOTICE-INS-CLAIM-<policy>-<year>-<day>` (lines 484–495, 583–599) | source-verified |
| 7-day hold uses integer crop-year days | `adjusterHoldUntilDay = reportedDay + CROP_ADJUSTER_HOLD_DAYS` (7) in `reportCropLossNotice`; `runTick` advances the clock by whole phases via `advancePhase` | source-verified |
| No invented capacity limit for the adjuster process | No capacity/crew/fuel fields consulted by any insurance handler; the scheduler capacity path is for field work orders only | source-verified |
| 72-hour notice cannot be backdated | `reportedDay` is forced to `state.clock.day`; caller `reportedDay` is echoed in `ignoredArgs`; `callerReportedDay` must equal `currentDay` (lines 497–554) | source-verified |
| Deadlines visible before committing | `observe-alerts.ts` publishes sales-closing 74, acreage-report 196, premium-due 227, Dec-10 cutoff 344 with enabling tools (`enroll_insurance`, `file_acreage_report`, `report_crop_loss`) (lines 705–735); `RMA_DEADLINES` in calibrated-finance.ts 212–221 | source-verified |
| Claim touches policy/loss/ledger, not work orders, field inventory, or labour | No scheduler, `assign_task`, or inventory mutation in any insurance handler; `insuranceOutletLotDecision` is a pure read that echoes ignored override keys | source-verified |
| Every sale outlet sees the same lot refusal truth | `insuranceOutletLotDecision` calls shared `refusedLotDisposal` + `sharedOutletLotBlock` and `fuelLotOutletGate` for diesel (insurance.ts 91–121) | source-verified |

## Complete trace

- **Public tool/action & schema.** `enroll_insurance` (enroll/cancel/renew) with required `crop` for enroll; `report_crop_loss` with `policyId`, `lotId|lot_id`, `lossDay`, caller `reportedDay|yearIndex|documentsComplete` treated as ignored; `claim_prevented_planting` with `policyId`, `eventId|event`, `acres`; `claim_non_crop_loss` with evidence `incidentId|eventId`; `get_insurance_status` read in `*`.
- **Registration / availability predicate.** Phase `M/A/E` for all mutations; no state/domain prerequisite; provider-visible once (see [01-exposed.md](01-exposed.md)).
- **Handler.** `insuranceToolEntries` as above.
- **Engine mutation.** `createInsurancePolicy` / `rmaInsurancePremiumCents` / `harvestYieldsBefore` / `aphYieldFromHistory`; no mutation of fields, herds, machines or workers.
- **Scheduler/Night caller.** None for enrollment/report/claim; prevented-planting settlement is Night-only via `settlementSweepsNight → settleDuePreventedPlanting` (see [03-executed.md](03-executed.md)).
- **Persisted state & invariants.** `state.insurance.policies`, `programsState.applications`/`funds`, `state.scheduled` for prevented-planting; `assertInsuranceState` validates coverage dates and claim clock.
- **Observation/alert.** `get_insurance_status` reports `adjusterService`, `rmaDeadlines`, policies with `holdActive`/`holdCleared`, premium totals, non-crop policies and claim counts. Deadlines are in `observe-alerts.ts`. There is no dedicated 72-hour notice deadline (INS-A6, Low).
- **Ledger/NAV settlement.** Premium bills on `premiumDueDay` once per coverage year (`insuranceBillingNight`); see [06-settled-durable.md](06-settled-durable.md).
- **Exact source symbols.** `tools/registry.ts#availableToolsForState`, `tools/registry/insurance.ts#insuranceToolEntries`, `engine/insurance-engine.ts#cropPolicyCoversDay`, `#reportCropLossNotice`, `#CROP_CLAIM_NOTICE_DAYS`, `#CROP_ADJUSTER_HOLD_DAYS`, `engine/calibrated-finance.ts#RMA_DEADLINES`, `engine/observe-alerts.ts` insurance deadline block.

## Gate verdict

**Pass.** A correct agent can enroll/renew (before day 74), file acreage (day 196), see premium due (day 227) and the Dec-10 cutoff (day 344), report a loss inside 72 hours with filed documents, and claim a qualifying prevented-planting event, all through provider-visible tools with no hidden state or caller-forged economics. No work-order, labour, inventory or capacity dependency exists for a claim.
