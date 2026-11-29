# Findings and fixes — Stockperson

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

| ID | Severity | Status | Class | Finding | Source evidence |
|---|---|---|---|---|---|
| SP-01 | Medium | partially fixed | source-verified | `stockperson` is absent from `SPECIALTY_FOR_OPERATION`; binding runs through `SPECIALTY_TASK_REQUIREMENTS`/`SPECIALTY_FOR_CARE_TASK` (now implemented). | `scheduler/index.ts:238-255`; `task-assignments.ts:437-447`; `workforce.ts:110-119` |
| SP-02 | Medium | open | source-verified | BCS/FEC/quarantine/movement diagnostics are partly herd-view values rather than distinct persisted diagnostic records. | `care.ts:158,368,561,583`; `observe-views.ts:1972-2030` |
| SP-03 | Medium | partially fixed | source-verified | Night −12 recovery now applies to ordinary day hands; skipped for overtime, injured and night-exposed hands. | `labor-system.ts:876-893,1020-1044` |
| SP-04 | Medium | open | source-verified | Night accrues wages only; penalty/premium quoted, injury comp claims posted. | `labor-system.ts:1057-1061,1100-1226`; `labor-payroll.ts:19` |
| SP-05 | High | open | source-only | No authorized fixed-seed 365-day run; full-season technical support and profitability not runtime-probed. | source-only; no runtime evidence |
| SP-SEAM | Low | open (doc drift) | source-verified | Specialty persists on `workerSeams[].specialty`, not `WorkerState`. | `workforce.ts:930-950`; `labor.ts:55-104` |

## Fix proposals and regression scenarios

- **SP-01** (Medium, partially fixed) — **Fix:** Add stock-mapped work-order operations or correct the prompt to cite the care/task requirement tables. **Positive regression:** A vaccinate duty requires the stockperson seam. **Negative regression:** A plain field work order does not require stockperson.
- **SP-02** (Medium, open) — **Fix:** Persist a care/diagnostic record per claimed reading or downgrade the claim. **Positive regression:** A care duty persists a care ledger record. **Negative regression:** No phantom diagnostic value is created.
- **SP-03** (Medium, partially fixed) — **Fix:** Apply recovery to all surviving hands and charge night exposure separately if unconditional recovery is desired. **Positive regression:** An 11 h non-overtime hand sheds 12 fatigue at Night. **Negative regression:** An injured/night-exposed hand is not returned to availability.
- **SP-04** (Medium, open) — **Fix:** Document two-phase settlement and comp posting. **Positive regression:** One `pay_payroll` call moves the payable once. **Negative regression:** A second call posts no cash change.
- **SP-05** (High, open) — **Fix:** Obtain operator authorization and record probe configuration. **Positive regression:** A seeded run reaches terminal state with intact invariants. **Negative regression:** Guard paths fail with specific codes and no harness fault.
- **SP-SEAM** (Low, open (doc drift)) — **Fix:** Correct prompt wording; do not fabricate a `WorkerState.specialty` field. **Positive regression:** A specialty assignment writes the seam and binds a stock chore. **Negative regression:** No `specialty` key is written on raw `WorkerState`.

## Now-fixed / resolved items (no longer reproduce)

- Prior 'stockperson unbound to any operation' claim — partially fixed: `SPECIALTY_TASK_REQUIREMENTS` and `SPECIALTY_FOR_CARE_TASK` now gate chores/care tasks. _[source-verified]_
- Prior blanket Night-recovery blocker — fixed for ordinary hands. _[source-verified]_
- Disposal clearance and onboarding ramp now surface in crew observation. _[source-verified]_
