# Gate 3 — Executed

**Verdict: Pass with caveat (FW-01)** [source-verified]. No runtime probe.

| Check | Current source reality | Symbol | Class |
|---|---|---|---|
| Validation / normalization / routing | `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the single handler; duplicate names rejected at build | `tools/registry.ts:907–917`; dispatcher path | source-verified |
| Idempotency | `soil_test` `testId` deterministic and replay-checked; wage settlement once at Night; payroll capped at `wagesPayableCents` | `field-work.ts:1154,1264–1267`; `labor-system.ts:963–967`; `labor-payroll.ts:35–49` | source-verified |
| Synchronous actions mutate state | Hire/train/assign/soil-test/scout/irrigate write workers, seams, fields, ledger, cash directly | stage 1–9 traces | source-verified |
| Work orders bind qualified resources | `FIELD_WORK_MIN_SKILL` + specialty/cert + `workerAvailable` + daily shift cap; `delegateWorkOrder` non-mutating refusals | `scheduler/index.ts:306–355`; `delegation.ts:834–874` | source-verified |
| Scheduler / Night actually run | `createLaborSystem` Night pass, `runNightDomainPasses`, `assertStateInvariants` every tick | `labor-system.ts:568+`, `#runNightDomainPasses:520–559`; `tick.ts:102–117` | source-verified |
| Rejection path specific & non-destructive | Yes for all gates; **enabling tool inverted on `soil_test` worker refusal** (FW-01) | `field-work.ts:1194–1213` | source-verified — FW-01 |

See [stage-05](stage-05-assignment-review-authority.md), [stage-09](stage-09-duties-and-state-interactions.md), [stage-10](stage-10-failure-modes.md).
