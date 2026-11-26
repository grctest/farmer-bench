# Verification record — Logistics driver

## What was actually done

- Read the full prompt `/workspace/farmer-bench/plan-prompt/workers-06-logistics-driver.md`.
- Read all non-test `lat.md/*.md` files used by the current implementation map plus §1 focus docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `machinery-labor.md`, `crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `land-water.md`, `spatial-realism.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `tool-domains.md`, `catalog-domains.md`, `glossary.md`, `scheduler.md`, `simulation.md`, `scoring.md`, `state-seams.md`. Excluded `lat.md/tests/**` and `lat.md/.cache/**`; did not read `plans/` or `deferred/` for status.
- Read root `README.md` and `CHANGELOG.md`.
- Re-derived all findings from current `src/` by direct reads and targeted grep: registry assembly, dispatcher validation/normalization/idempotency, labor/workforce/labour-management/crew-morale/worker-performance/task-assignments/delegation/scheduler/capacity/machinery/machinery-system/elevator/crop-haul/logistics tool handlers, observe/observe-views, ledger/scoring/invariants, and the labour catalog JSON.
- `lat search` returned no results (no semantic-search API key); `lat locate`/direct reads were used instead, as permitted.

## What was explicitly NOT done

- No `bun test`, no `bun run check` / full check chain, no `lat check` modification of source, no live model provider, no dispatcher probe. **Runtime behaviour is not re-probed.**
- No source, test, catalog, config or `lat.md/` file was modified. No sibling audit folder was read or written.

## Evidence classes used

| Class | Where used |
|---|---|
| source-verified | All 11 findings and all stage evidence matrices (current `src/` reads and grep). |
| committed-artifact | Reference NAV/profit flags, 365-day/1460-tick horizon, snapshot dedupe and prompt-truncation claims (`README.md`, `CHANGELOG.md`, `lat.md/remediation-state.md`, `lat.md/simulation.md`). Dated evidence only; not proof of today's runtime. |
| historical | None used for status. Prior audit folders were not consulted. |
| runtime-probed | None. No fixed-seed run was executed. |

## Context for any cited artifact

- Seed(s): published reference uses seeds 1–3; seed 1 is unprofitable and seeds 2–3 profitable in the current committed baseline (committed-artifact, `lat.md/agent-readiness.md:83`, `lat.md/remediation-state.md:33`). This is a whole-scripted-run figure, **not** logistics-driver profitability.
- Ruleset: `standard` (default); `realism_v1` only mentioned where source guards are ruleset-specific.
- Opening scenario: canonical standard opening (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`).
- Horizon: 365 days / 1460 ticks (`core/calendar.ts`, `lat.md/core-primitives.md:25-29`).

## Cross-checks performed in source

- **Single registrations:** `hire_worker`, `haul_load`, `schedule_delivery`, `settle_elevator`, `pay_payroll`, `train_worker`, `manage_workforce`, `delegate_work_order`, `verify_task`, `activate_work_order`, `get_elevator_matrix`, `refuel` — each appears in exactly one tool-registry file.
- **Schema parity:** generated per-tool key table in `src/farmbench/tools/input-schema-fallbacks.json` includes `cdlExemptMiles`, `certifications`, `hourlyWageCents`, `shiftHours`, `role`, `skill`, `bushels`, `dest`, `machineId`, `operatorId`, `distanceKm` for the relevant tools; `validateToolArgs` (`runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`tools/registry-types.ts`) run in `runner/dispatcher.ts:1169,1387`. No schema-parity finding.
- **Dispatcher:** argument shape check, closed-schema validation, phase/bankruptcy gates, idempotency keyed by `callId` + content hash, `invokeBatch` rollback, typed error classification (`runner/dispatcher.ts:1155-1421`; `lat.md/tools.md:13-18`).
- **Tick/invariants:** `runTick` calls `assertStateInvariants` each tick (`engine/tick.ts:80-103`); worker seams validated in `invariants-foundation.ts:386-394`; haul effect validated in `invariants-foundation.ts:796-798`.
- **Unwired helpers:** `hireWorker` (labour-management.ts:21) has no caller (LOG-010); `axleLimitLb`/`springFrostRestrictionsActive` imported but unused in `engine/machinery.ts` (LOG-001).
- **Per-diem:** no `perDiem`/`per_diem` symbol exists in `src/` — correctly not simulated.
- **Contractor separation:** contractor hauling creates `operatorId:'CONTRACTOR'` synthetic orders that post booking costs without worker-seam or wage effects (`tools/registry/machinery.ts:1224-1319`); hired-driver hauling uses `WorkerState` and the labour payroll path. Not conflated.
- **Fuel reserve:** `FUEL_TANK_RESERVE_L = 5` (`engine/machinery.ts:819`), `fuelBurnAgainstReserve` (912-932), night pause + `FUEL_RESERVE_LOW` notice (`engine/machinery-system.ts:253-258,276-288,300`). Real constraint when the machine is in the `fuelTankL` regime.
- **Queue:** `elevatorQueueWaitHours`/`elevatorQueueThroughput` (`engine/elevator.ts:407-430`), queue cost in `settle_elevator`, `DELIVERY_DEFERRED` on deferred throughput. Wait delays the receivable and prices idle cost.

## Gate-by-gate audit conclusion

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Partial (LOG-004) |
| Effective | Partial (LOG-001, LOG-002, LOG-003, LOG-006) |
| Observable + recoverable | Partial (LOG-004, LOG-009) |
| Settled + durable | Partial (LOG-005) |
| Repeatable + economical | Not verifiable |

## Bottom line

**Overall: Partially functional.** **Technical support: Partially functional.** **Economic viability: Not verifiable.** The strongest verified positive is that hired logistics driving is a real, persisted, settled loop distinct from CONTRACTOR hauling, with a genuine earned-CDL exam, skill gate, payroll/comp, 5 L fuel reserve and elevator queue. The decisive gaps are that the three advertised load laws have no live caller, the CDL exemption and reported distance are caller-controlled, the role wage band is not enforced, a gate-rejected haul still charges freight, and unpaid wages are invisible to NAV.

All claims in this folder are source-only. Nothing here should be read as a fixed-seed runtime success.
