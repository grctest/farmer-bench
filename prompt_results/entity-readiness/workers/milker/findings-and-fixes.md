# Findings and fixes — Milker

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

| ID | Severity | Status | Class | Finding | Source evidence |
|---|---|---|---|---|---|
| MK-01 | Low | open (doc drift) | source-verified | Specialty lives on `state.workerSeams[].specialty`, not on `WorkerState`; the prompt's `WorkerState.specialty` wording is wrong. | `src/farmbench/engine/workforce.ts:930-950`; `src/farmbench/engine/labor.ts:55-104` |
| MK-02 | Medium | open | source-verified | No consolidated parlour-crew observation of milkings done + tank temp + SCC + withdrawal; herd views carry the gates piecemeal. | `src/farmbench/engine/observe-views.ts:1972-2030,2222-2384` |
| MK-03 | Medium | partially fixed | source-verified | Night −12 recovery now applies to ordinary day workers (`orderHours=0` at Night); still skipped for overtime, injured and night-exposed hands. | `src/farmbench/engine/labor-system.ts:876-893,1020-1044` |
| MK-04 | Medium | open | source-verified | Night accrues wages only; `pay_payroll` debits cash. Penalty/premium are quoted, though injury comp claims now post to insurance/cash. | `src/farmbench/engine/labor-system.ts:1057-1061,1100-1226`; `src/farmbench/tools/registry/labor-payroll.ts:19` |
| MK-05 | High | open | source-only | No fixed-seed 365-day public-dispatcher run authorized; full-season technical support and entity profitability not runtime-probed. | source-only; no runtime evidence |

## Fix proposals and regression scenarios

- **MK-01** (Low, open (doc drift)) — **Fix:** Correct prompt/doc wording to cite `workerSeams.specialty`; do not add a duplicate field. **Positive regression:** `manage_workforce action=specialty` writes the seam and a milking order binds. **Negative regression:** No `specialty` key is written onto the raw `WorkerState` object.
- **MK-02** (Medium, open) — **Fix:** Add a parlour-crew view combining milkings done, tank temp, SCC and withdrawal with the next enabling tool. **Positive regression:** A missed milking appears in the parlour-crew view with `enablingTool`. **Negative regression:** No phantom milk lot is minted by a missed milking.
- **MK-03** (Medium, partially fixed) — **Fix:** Apply recovery to all surviving hands and charge night exposure as a separate additive debit if unconditional recovery is desired. **Positive regression:** An 11 h non-overtime hand sheds 12 fatigue at Night. **Negative regression:** An overtime/injured/night-exposed hand is not returned to availability by the −12 rule.
- **MK-04** (Medium, open) — **Fix:** Document two-phase settlement and comp-claim posting in the design doc. **Positive regression:** One `pay_payroll` call moves the payable to cash exactly once. **Negative regression:** A second call with zero payable posts no cash change.
- **MK-05** (High, open) — **Fix:** Obtain operator authorization and record seed/ruleset/opening scenario/horizon. **Positive regression:** A seeded run reaches terminal state with intact invariants. **Negative regression:** Guard paths fail with specific codes and no harness fault.

## Now-fixed / resolved items (no longer reproduce)

- Prior missing `SPECIALTY_FOR_OPERATION.milking='milker'` concern — now present (`scheduler/index.ts:254`). _[source-verified]_
- Prior 'buildObservation omits onboarding ramp' claim — fixed: `readiness.crew[].rampDaysRemaining` published (`observe-views.ts:1143`). _[source-verified]_
- Prior 'any booked order hours suppress Night recovery' claim — partially fixed: `orderHours=0` at Night. _[source-verified]_
