# Farm owner — verification record (re-run 2026-11-28)

## Verified directly from current source

- `HEAD = b170effb` (prior audit used `b22a8a34`); `labor.ts`, `observe.ts`, `wellbeing-system.ts`, `owner-health.ts`, `labor-system.ts` and tool registries were re-read (not inferred from prior folders).
- Symbols confirmed: `ORG_OWNER_ID` (`delegation.ts:30`), `orgChart` (`:103`), `verifyTask` (`:221`), `delegateWorkOrder` (`:590`), spans (`:33,36`); `OWNER_LABOR_COST_CENTS_PER_HOUR` (`labor.ts:428`), `OWNER_OPERATOR_BANDS` (`:437`), `ownerWorkOutcome` (`:573`), `workerAvailable` (`:418`), `settleWorkerPay` (`:317`), `updateWorkerDay` (`:144`), `recordOperatorHoursWorked` skipping owner (`:503-511`); `ownerStatusPayload` (`wellbeing-system.ts:434`), `isOwnerUnavailable` (`:420`), recovery constants (`:368,375`); `applyHouseholdNight` (`labor-system.ts:571`), private Night pass (`:678`) and private `rollInjury` (`:184`), public `createLaborSystem` (`:719`); `get_owner_status` (`tools/registry/observe.ts:1584`), `buildObservation` lifecycle block (`observe.ts:3084-3104`).

## Not verified

- No `bun test`, no full check chain, no live model provider, no public-dispatcher invocation, no fixed-seed 365-day run.
- No runtime proof of worker booking, payroll posting, injury recovery or year-boundary persistence.
- Prior audit folders are `historical`; they did not establish current status.

## Evidence classification

| Class | Used for |
|---|---|
| `source-verified` | All six open findings, the resolved work-gating state, and every symbol citation |
| `runtime-probed` | None |
| `committed-artifact` | Earlier owner-health fix referenced as dated evidence only |
| `historical` | Pre-existing `prompt_results/entity-readiness/**`, excluded from status |

## Verdict reconciliation

Overall **Partially functional**: the owner loop is source-verified present (non-replaceable root, unpriced labour, fatigue/injury gates, certification exemption, span 10, Night persistence, terminal work gating), but the dedicated status tool omits lifecycle state, off-farm income lacks a ledger line, and economics/durability were not runtime-established.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/community.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/labor.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/wellbeing-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/tools/registry/delegation.ts`, `src/farmbench/tools/registry/labor-payroll.ts`, `src/farmbench/tools/registry/labor.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 2 prior finding(s) resolved, 6 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
