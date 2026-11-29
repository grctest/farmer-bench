# Stage 10 — Sale economics by grade — Partially functional

**Verdict: Partially functional.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Coop quote and canonical grade table | sugar_beet.json#base_price; grade-discounts.ts#GRADE_DISCOUNTS | source-verified | Effective | US No.1 haircut 0. |
| Settled price caps lot value at quote | market-sale-paths.ts:205-290, cap at :274 | source-verified | Effective | Value factor >1 cannot lift cash. |
| Every outlet shares authority | elevator.ts#buildSettlementTicket; tools/registry/markets.ts; market-channels.ts; markets-specialty.ts | source-verified | Effective | runtime-probed NOT RUN. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args are normalized and validated before the handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (`createSchedulerSystem`, engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Downside value factors and grade haircuts reduce cash; upside is suppressed — source-verified.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- SB-01 (High): factor upside unreachable.
