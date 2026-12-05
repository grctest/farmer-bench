# 105 — Verification (no execution)

Method: read/glob/grep only. No bash/tests/lint/typecheck/`lat check`/providers run. Runtime **not re-probed**.

## §1 documents read

Root `README.md`/`CHANGELOG.md`; `lat.md/scheduler.md`, `machinery-labor.md`, `enterprise-economics.md` (#Ancillary income), `state-seams.md`, `scoring.md`. §1-named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` absent under `lat.md/` (glob); `lat locate` returned no sections — direct reads used.

## Chain traced (source-verified)

`TOOL_REGISTRY` (`registry.ts:584-650`) → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` (:745-764, `active-domains.ts#hasDomain`) → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` (`dispatcher.ts:967`) → work-order creation/activation (`registry-work-orders.ts`, `registry-work-order-activation.ts`) → scheduler tick (`scheduler/index.ts#createSchedulerSystem/#runScheduler` paths, `sortWorkOrders`, `selectNextQueuedOrder`, `preemptForHigherPriority`) with `capacity.ts#capacityResourcesForState/#phaseCapacity` derived once per tick → Night (`automation.ts#runNightAutomations`, `advancePowerNight`, `labor-system.ts#dailyLaborCycle`) → ledger (`postWorkOrderCosts`) → NAV (`scoring.ts#computeNav/#assembleNav`, audit buckets excluded from totals).

## Symbol checks (grep src)

| Symbol | Owner | Status |
|---|---|---|
| `capacityResourcesForState` | `scheduler/capacity.ts:365` | exist; callers scheduler tick, activation, `get_action_capacity` |
| `dailyLaborCycle` | `labor-system.ts:158` | exist; Night caller :1063 |
| `sortWorkOrders` / `selectNextQueuedOrder` | `work-orders.ts:1410/1587` | exist; callers scheduler index (4 sites) |
| `enterpriseId` | `work-orders.ts:367,548` | exist; arbitration+observe only (F105-01) |
| `postWorkOrderCosts` | `scheduler/index.ts:1865` | exist; memo has order.id, no enterprise key |
| `useAutomationAsset` | `automation-assets.ts:242` | exist; caller `automation.ts:222` once per executed asset |
| `workWindowGateForOrder` | `work-windows.ts:340` | exist; caller scheduler index |
| `computeNav` / `assembleNav` | `scoring.ts:782/679` | exist; buckets counted once |

## Claims register

- Source-verified: single capacity pool derivation, priority+round-robin+starvation arbitration, queue/preempt/resume, once-per-night wear and once-per-order cost posting, NAV bucket single-count and audit-bucket exclusion, absence of enterprise cost allocation.
- Committed-artifact: reference-driver losses (README) — not used for trio economics. Runtime-probed: none.
