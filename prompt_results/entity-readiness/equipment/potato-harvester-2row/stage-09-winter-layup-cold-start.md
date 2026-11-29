# Stage 9: Winter lay-up and cold start — Potato harvester (2-row trailed) (re-audit)

Stage gate assessment for `potato_harvester_2row` under the fixed persona. Evidence is source-derived from current `src/`/`lat.md/`; no dispatcher path was re-probed.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Evidence matrix

| Claim / gate | Exact source symbol | Evidence class | Status | Finding |
|---|---|---|---|---|
| Lay-up cost, state and activation path | `tools/registry/machinery-logistics.ts#layUpToolEntry:1114; machinery-system.ts#applyMachineLayUp:1582` | source-verified | resolved | COMMON-08 |
| Cold exposure caps and cold-start risk | `engine/machinery.ts#machineColdExposureLossPct, #coldStartFailureRisk; machinery-system.ts:1688` | source-verified | pass | — |
| Helper exportability | `engine/machinery-system.ts:1582` | source-verified | gap | COMMON-02 |

## Complete trace

- **Public tool/action and schema:** `TOOL_REGISTRY` entries in `src/farmbench/tools/registry/`; closed input schema from `exportToolSchemas` (`tools/registry.ts:807`) and `fallbackArgKeysFor` (`input-schema-fallbacks.ts:909`).
- **Registration and availability predicate:** `providerVisibleTools` / `availableToolsForState` (`tools/registry.ts`, `engine/active-domains.ts`) with phase/domain locks from `engine/clock.ts`.
- **Handler:** the `invoke` closure on the tool entry; `invokeTool`/`normalizeToolArgKeys` (`tools/registry.ts`, `tools/registry-types.ts:316`).
- **Engine mutation:** the named engine helper under `src/farmbench/engine/` (see evidence matrix).
- **Scheduler/Night caller:** `engine/scheduler/work-orders.ts`, `engine/registry-work-order-*.ts` and Night systems via `engine/machinery-system.ts#createMachinerySystem` / `engine/tick.ts#runTick`.
- **Persisted state and invariants:** `src/farmbench/engine/state/` (`invariants.ts#assertStateInvariants`), validated at `runner/dispatcher.ts:1579` and `engine/tick.ts:103`.
- **Observation/alert:** `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts`, `engine/observe-views.ts`.
- **Ledger/NAV settlement:** `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/finance.ts`.
- **Exact source symbols (this stage):** `tools/registry/machinery-logistics.ts#layUpToolEntry:1114; machinery-system.ts#applyMachineLayUp:1582`; `engine/machinery.ts#machineColdExposureLossPct, #coldStartFailureRisk; machinery-system.ts:1688`; `engine/machinery-system.ts:1582`.
- **Evidence class (this stage):** source-verified (current source reads); runtime behavior not re-probed.

## Stage verdict

This stage is **partially functional** under the source-only gate set. Open findings on this stage: **COMMON-02** [Low].

Findings are detailed with fix and regressions in `findings-and-fixes.md`.
