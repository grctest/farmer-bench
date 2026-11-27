# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional technically; economic viability Not verifiable.** A fixed-seed 365-day run can reach terminal state through `runTick` with invariants, and year-to-year persistence of machine condition/calibration/compaction is source-verified. Entity-specific profitability was not probed.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| 365-day / 1460-tick horizon | `SEASON_HORIZON_DAYS` `season/manager.ts`; `lat.md/agent-readiness.md#Strictly crops-only farmer` (committed) | source-verified + committed-artifact | PASS |
| `runTick` advances phase, runs canonical systems, validates invariants | `engine/tick.ts#runTick:88-113`, `#CANONICAL_SYSTEM_ORDER:24-40` | source-verified | PASS |
| Machine/calibration/compaction persist across tick/year | `calibrationDays` ordinal (absolute), `layUpYearIndex`, `field.compaction` persisted; 365-day ordinal `engine/machinery.ts#dayOrdinal:368` | source-verified | PASS |
| `assertStateInvariants` covers machines/work orders/ledger | `engine/state/invariants.ts:462-465,795,842,896-904`; `engine/ledger.ts#assertLedgerBalanced` | source-verified | PASS |
| `postLedgerEntry` single posting | `engine/ledger.ts#postLedgerEntry`; `applyEffects` used by all planter money paths | source-verified | PASS |
| Scoring counts implement/NAV | `engine/scoring.ts:461-462,510,549,571` | source-verified | PASS |
| Second cycle repeatable | Same handler paths with carried state; no per-year reset of machine condition | source-verified | PASS (static analysis) |
| 9 ac/h advantage vs breakdown exposure | 9 ac/h unused (F2); degraded work-rate uses default rate | source-verified | FAIL |
| Entity profitability on fixed seed | No entity-specific runtime run performed | not re-probed | NOT VERIFIABLE |

## Full trace

- **Public tool / action + exact schema:** full planter tool surface across stages 1–11; no new tool for profit reconciliation.
- **Registration / availability predicate:** `TOOL_REGISTRY` `tools/registry.ts:380-441`; `providerVisibleTools` `:520-522`; `availableToolsForState` `:498-517`.
- **Handler:** `invokeTool` `runner/dispatcher.ts:798-869`, `invokeToolCore` `:881+`; validation `runner/tool-validation.ts#validateToolArgs:39`; normalization `tools/registry-types.ts#normalizeToolArgKeys:276`.
- **Engine mutation:** all planter mutations summarized in stages 1–10.
- **Scheduler / Night caller:** `runTick` `engine/tick.ts:88-113`; machinery Night pass `engine/machinery-system.ts:301-314`; finance night `engine/finance-system.ts#createFinanceSystem`.
- **Persisted state + invariants:** `assertStateInvariants` every validated tick and persisted read (`lat.md/invariants.md:5`); snapshot dedupe `engine/facade.ts#stateHash` (`lat.md/remediation-state.md:15`).
- **Observation / alert:** `buildObservation` `engine/observe.ts#buildObservation`; `get_observation` delta mode `runner/dispatcher.ts`.
- **Ledger / NAV settlement:** `postLedgerEntry`, `scoreFarmRun` `engine/scoring.ts`; published reference flags checked by `scripts/check-reference-year.ts` (committed-artifact).
- **Exact source symbols:** `engine/tick.ts#runTick:88`, `#CANONICAL_SYSTEM_ORDER:24`; `engine/state/invariants.ts#assertStateInvariants`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `season/manager.ts#SEASON_HORIZON_DAYS`.
- **Evidence class:** source-verified for structure/repeatability; committed-artifact for published reference margins; economic result explicitly **not re-probed** and no reference margin attributed to this implement.
