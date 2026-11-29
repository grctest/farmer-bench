# Stage 3: Work enabled, crop scope and compatibility — Potato harvester (2-row trailed) (re-audit)

Stage gate assessment for `potato_harvester_2row` under the fixed persona. Evidence is source-derived from current `src/`/`lat.md/`; no dispatcher path was re-probed.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Evidence matrix

| Claim / gate | Exact source symbol | Evidence class | Status | Finding |
|---|---|---|---|---|
| `[crop]` scope at activation | `engine/scheduler/machine-capability.ts:419,609; engine/machinery.ts#headerCoversCrop` | source-verified | resolved | COMMON scope |
| Configure validity | `engine/machinery.ts#checkMachineConfigure` | source-verified | pass | — |
| Tractor hp / attach / travel accrual | `engine/machinery.ts#machineWorkRateFactor; tools/registry-work-orders.ts:736` | source-verified | pass | — |
| Operator/crew binding or queue | `engine/scheduler/work-orders.ts; tools/registry-work-order-activation.ts` | source-verified | pass | — |
| Double-booking guard | `tools/registry/machinery.ts#buy_machine; engine/scheduler/machine-capability.ts` | source-verified | pass | — |

## Complete trace

- **Public tool/action and schema:** `TOOL_REGISTRY` entries in `src/farmbench/tools/registry/`; closed input schema from `exportToolSchemas` (`tools/registry.ts:807`) and `fallbackArgKeysFor` (`input-schema-fallbacks.ts:909`).
- **Registration and availability predicate:** `providerVisibleTools` / `availableToolsForState` (`tools/registry.ts`, `engine/active-domains.ts`) with phase/domain locks from `engine/clock.ts`.
- **Handler:** the `invoke` closure on the tool entry; `invokeTool`/`normalizeToolArgKeys` (`tools/registry.ts`, `tools/registry-types.ts:316`).
- **Engine mutation:** the named engine helper under `src/farmbench/engine/` (see evidence matrix).
- **Scheduler/Night caller:** `engine/scheduler/work-orders.ts`, `engine/registry-work-order-*.ts` and Night systems via `engine/machinery-system.ts#createMachinerySystem` / `engine/tick.ts#runTick`.
- **Persisted state and invariants:** `src/farmbench/engine/state/` (`invariants.ts#assertStateInvariants`), validated at `runner/dispatcher.ts:1579` and `engine/tick.ts:103`.
- **Observation/alert:** `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts`, `engine/observe-views.ts`.
- **Ledger/NAV settlement:** `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/finance.ts`.
- **Exact source symbols (this stage):** `engine/scheduler/machine-capability.ts:419,609; engine/machinery.ts#headerCoversCrop`; `engine/machinery.ts#checkMachineConfigure`; `engine/machinery.ts#machineWorkRateFactor; tools/registry-work-orders.ts:736`; `engine/scheduler/work-orders.ts; tools/registry-work-order-activation.ts`; `tools/registry/machinery.ts#buy_machine; engine/scheduler/machine-capability.ts`.
- **Evidence class (this stage):** source-verified (current source reads); runtime behavior not re-probed.

## Stage verdict

This stage is **source-verified functional** under the applicable gates; no open finding is assigned to it. Runtime success and second-season repeatability remain not re-probed.

Findings are detailed with fix and regressions in `findings-and-fixes.md`.
