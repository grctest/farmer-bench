# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree. Fixed-seed probes were run; no live model provider and no full season.

## Inputs read

- `lat.md/community-welfare.md`
- `lat.md/scheduler.md`
- `lat.md/machinery-labor.md`
- `lat.md/invariants.md`
- `lat.md/tool-plumbing.md`
- `prompts/testing_prompts/04-worker-illness-reassignment-farmer.md`
- `lat.md/tests/unit-engine.md#worker illness and reassignment`

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes (line 518) | yes | 40 |
| `src/farmbench/engine/labor-system.ts#rollWorkerIllness` | yes | yes (line 345) | no (private) | 2 |
| `src/farmbench/engine/labor-system.ts#dailyLaborCycle` | yes | yes (line 165) | yes | 2 |
| `src/farmbench/engine/delegation.ts#delegateWorkOrder` | yes | yes (line 845) | yes | 3 |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes (line 275) | yes | 28 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes (line 350) | yes | 25 |
| `src/farmbench/engine/scheduler/work-orders.ts#resumeWorkOrder` | yes | yes (line 873) | yes | 14 |
| `src/farmbench/engine/state/invariants-foundation.ts#assertLabourWorkers` | yes | yes (line 406) | yes | 2 |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | yes (line 402) | yes | 5 |
| `src/farmbench/engine/labor.ts#updateWorkerDay` | yes | yes (line 178) | yes | 18 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (line 5509) | yes | 16 |
| `src/farmbench/engine/clock.ts#clockAtTick` | yes | yes (line 86) | yes | 68 |

`rollWorkerIllness` is a module-private function; `lat.md/community-welfare.md` names it as a symbol link even though it is not exported. The behavior is reachable through `createLaborSystem`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/community-welfare.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tool-plumbing.md` | yes |

## Fixed-seed probe results

Command: `bun /tmp/probe_final.ts` (seed `271`, `standard` config, catalog loaded, no provider).

```text
--- onset ---
illness {"daysRemaining":2} deterministic true
notice [ "NOTICE-ILLNESS-W-F1-0-1" ]
available false qualified false
payAccrued 0 wagesPayable 0 lastSettled 0
observation illness {"daysRemaining":2}
invariants onset OK
--- reassignment ---
ill delegate OPERATOR_EXHAUSTED order {"id":"WO-ILL","op":null,"status":"queued"} unchanged true
healthy delegate OK order {"id":"WO-ILL","op":"W-H","status":"queued"}
delegated notice NOTICE-DELEGATED-WO-WO-ILL
invariants reassignment OK
resume ill OPERATOR_EXHAUSTED order operator null
--- recovery ---
daysSeen [ 2, 1 ] illness after null available true qualified true
invariants recovery OK
```

Negative/scope controls:

```text
seed 271                   illness {"daysRemaining":2} notices 1
seed 1                     illness null notices 0
seed 2                     illness null notices 0
seed 42                    illness null notices 0
seed worker-illness        illness null notices 0
morning seed 271           illness null
illness daysRemaining=5    throws "labour worker W-F1 is invalid"
```

Scheduler reassignment probe (`bun /tmp/probe_sched.ts`):

```text
illness {"daysRemaining":2}
after scheduler operator W-owner status active
reassigned notices [ "WO-ILL: delegated operator W-F1 unavailable, assigned W-owner" ]
orders count 1
```

## Existing test runs

- `bun test tests/unit/entity-readiness/workers-field-worker.test.ts` — 22 pass, 0 fail (includes the three illness tests from `lat.md/tests/unit-engine.md#worker illness and reassignment`).
- `bun test tests/unit/entity-readiness/workers-foreman.test.ts -t "ill workers can be replaced on queued work"` — 1 fail at setup (`CATALOG_REQUIRED` from `hire_worker` because the test helper omits `catalog`); see F3 in [findings-and-fixes.md](findings-and-fixes.md).

## Summary

- Anchors checked: 12
- Missing anchors: 0
- Unexported anchors: 1 (`rollWorkerIllness`, expected/private)
- lat.md references unresolved: 0
- Runtime probes documented: 4 (`probe_final`, `probe2`, `probe_sched`, `probe4`); no provider/season run

## Post-implementation verification (2026-12-31)

Commands were run from `/workspace/farmer-bench` against the current tree after the F1–F3 changes.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-foreman.test.ts -t "illness blocks an assignment but another qualified hand can take it"` | Pre-fix baseline: fail at setup (`CATALOG_REQUIRED`). |
| `bun test tests/unit/entity-readiness/workers-foreman.test.ts -t "ill workers can be replaced on queued work"` | Pass: 2 tests, 16 assertions, including F2 same-operator refusal and F1 illness guidance. |
| `bun test tests/unit/entity-readiness/workers-field-worker.test.ts -t "FW-illness temporary worker absences"` | Pass: 2 tests, 9 assertions. |
| `bun test tests/unit/enabling-tool-integrity.test.ts` | Pass: 16 tests, 227 assertions; all notice-to-tool references resolve. |
| `bun test tests/owner-labour.test.ts -t "a hire without catalog wage bands is refused with CATALOG_REQUIRED"` | Pass: 1 test, 3 assertions. |
| `bun /tmp/probe_worker_illness_farmer.ts` | Pass: illness refusal returns `OPERATOR_EXHAUSTED` with reassignment reason and `enablingTool: delegate_work_order`; same-operator refusal returns the same; healthy reassignment returns `OK` with one order; `rest_worker` preserves illness; `noticeEnablingTool('WORKER_ILLNESS')` returns `delegate_work_order`. |
| `bunx biome check src/farmbench/engine/delegation.ts src/farmbench/tools/registry/delegation.ts src/farmbench/engine/observe-alerts.ts tests/unit/entity-readiness/workers-foreman.test.ts` | Exit 0. Four pre-existing `noShadow` warnings remain elsewhere in `observe-alerts.ts`; no error in changed lines. |
| `bun test tests/unit/entity-readiness/workers-foreman.test.ts` | 19 pass, 6 fail. The six failures are outside F1–F3 and cover records filing, autonomy review, withholding, build qualification, and manager-exhaustion policy; they are not in the illness/reassignment path. |
| `bun test tests/unit/entity-readiness/workers-equipment-operator.test.ts` | 17 pass, 8 fail. The failures are outside F1–F3 (no-show/progress and qualification seams); the exhaustion-guidance tests pass. |

### Fresh probe output

```text
ill refusal OPERATOR_EXHAUSTED {"orderId":"WO-ILL","workerId":"W-F1","managerId":"W-owner","reason":"worker is ill; reassign the order to another qualified worker","enablingTool":"delegate_work_order"}
same-operator refusal OPERATOR_EXHAUSTED {"orderId":"WO-ILL","workerId":"W-F1","managerId":"W-owner","reason":"worker is ill; reassign the order to another qualified worker","enablingTool":"delegate_work_order"}
healthy reassignment OK W-H 1
rest leaves illness {"daysRemaining":3}
WORKER_ILLNESS enabling tool delegate_work_order
```

The F1–F3 implementation is complete. No `lat.md` file was changed, so `lat check` was not required.

### Re-verification on the current tree

| Command | Result |
|---|---|
| `bun /tmp/probe_worker_illness_farmer.ts` | Pass (same output as above). |
| `bun /tmp/probe_illness_fix.ts` | Pass: Night onset `daysRemaining: 2`, illness refusal with reassignment guidance, same-operator ill refusal, same-operator healthy `OK`, healthy delegation, `WORKER_ILLNESS` -> `delegate_work_order`, `rest_worker` preserves illness, invariants OK. |
| `bun test tests/unit/entity-readiness/workers-foreman.test.ts -t "ill workers can be replaced on queued work"` | 2 pass / 0 fail (16 assertions). |
| `bun test tests/unit/enabling-tool-integrity.test.ts` | 16 pass / 0 fail (227 assertions). |
| `bun test tests/unit/entity-readiness/workers-field-worker.test.ts` | 25 pass / 0 fail. |


