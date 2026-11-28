# Stage 4 — Per-cut hours and the work-order binding

## Claim under audit

Does each flower cut book per-cut hours derived from acreage and a stem cut rate through `dailyLaborCycle`/`updateWorkerDay`, bounded by shift caps, and do `HOURS_PER_ORDER_PHASE_TICK`/`operatorHoursWorkedOnDay` reconcile?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `stemCutRate` / cut-rate symbol | source-verified (absent) | repository-wide search returned none (F-01) |
| `crop-completion.ts#applyFlowerHarvestCompletion:1339-1365` | source-verified | bunches = `biologicalYieldPerAcre × field.acres`; no hours booked |
| `labor.ts#HOURS_PER_ORDER_PHASE_TICK:295` | source-verified | generic 2 h per order phase tick, used at `labor-system.ts:746` |
| `labor-system.ts#dailyLaborCycle:134-158`, call `:882-893` | source-verified | books generic `bookedHours` from order/duty hours only |
| `labor.ts#OWNER_OPERATOR_BANDS:289`, `#workerWithinDailyShiftCap:323` | source-verified | overtime/shift caps live |
| `labor.ts#updateWorkerDay:130` | source-verified | applies hours/fatigue/pay on real state |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | flower harvest work order (`harvest`) | generic scheduler tool | completes cut, books 2 h/phase-tick generic | labor Night `dailyLaborCycle` | `worker.hoursWorked`, `fatigue` | work-order view | wage from generic hours | `labor-system.ts:746,882-893`, `crop-completion.ts:1250-1429` | source-verified |

There is no acreage×cut-rate derivation and no requirement that a cut book positive hours; `workerSkillFactor` at `:1363` changes value only. **F-01 (Critical)** and **F-06 (Low)**.

## Verdict

**Not functional (source)** for per-cut hours. Runtime not re-probed.

## Regression scenarios

Positive: a four-window cut books positive capped hours and fatigue rises per cut (after F-01). Negative: a cut completes with zero flower-specific hours; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
