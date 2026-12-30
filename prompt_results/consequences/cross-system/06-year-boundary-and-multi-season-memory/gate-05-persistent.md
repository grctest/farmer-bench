# Gate 5 — Persistent

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** does every listed stamp survive tick, phase close, day 365 and a 730-day continuation for its documented duration?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | Advancing actions `end_phase`, `advance_one_day`, `end_day`; observation `get_observation`/`get_notices`/`get_soil_report`/`get_field_status`/`get_perennial_status`/`get_upcoming_obligations`; mutation actions in gate 1. |
| Registration / availability | As gate 1; clock tools are interactive-phase gated as published. |
| Handler | `tools/registry/clock.ts#end_phase`/`#end_day`; `runner/dispatcher.ts` opens/restores sessions and clamps sleep at horizon; `runner/phase-advance.ts` calls `facade.ts#endPhase`. |
| Engine mutation | `clock.ts#advancePhase` (day 365 night → yearIndex+1, day 1, morning); every other system keeps its state; no reset branch exists for the audited stamps. `facade.ts#endPhase` short-circuits bankrupt runs (no tick). |
| Scheduler / Night caller | `tick.ts#runTick` with the fixed 16-slot `CANONICAL_SYSTEM_ORDER`; `systems.ts#createStandardSystems`; `finance-system.ts#createFinanceSystem` (Night-only subsystem body). |
| Persisted state | Everything in gates 2 and 4; note `persistence/snapshot-storage.ts#writeSnapshotImpl` stores canonical state and `#parseSnapshotRow` re-verifies hash + invariants, while `persistence/run-store.ts` commits phases. |
| Observation / alert | Alerts recomputed from persisted state each observation (e.g. `weedManagementAlerts`, `deepCompactionCarryoverAlerts`, `perennialBlockAlerts`, `perennialPaybackAlerts` if used); `observe.ts#buildObservation`. |
| Recovery action | As gate 7; recovery is not a reset (history remains). |
| Buyer / disposal gate | Reads persisted carried truth (gate 4). |
| Ledger / NAV settlement | Ledger, loan, scheduled and NAV snapshots survive snapshots; `scoreFarmRun` opening and terminal states share the same canonical state truth. |
| Exact source symbols | `engine/clock.ts#advancePhase`; `engine/tick.ts#runTick`; `engine/facade.ts#endPhase`; `persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertClock`, `#assertStateInvariants`. |

## 365-day persistence checks

| Carryover | Survives rollover? | Evidence |
|---|---|---|
| `weedSeedbank` | Yes — advanced every tick, no reset in `advancePhase`/`agronomy.ts` | source-verified |
| `herbicideCarryover` | Yes — decay continues; no reset | source-verified |
| `compaction` / `rootingDepthCm` | Yes — night decay only; no reset; note surface **does** decay (bounded) | source-verified |
| `deepCompaction` | Yes — no decay in tick; therefore persists unchanged (F-03 readout differs) | source-verified |
| `fieldHistory` / `zoneHistories` | Yes — keyed by `yearIndex`, last 4 kept | source-verified |
| `perennialBlock` (age, prune, thin, yield history, disease, frost injury) | Yes — all year-indexed; no day-1 clear | source-verified |
| `herd.disease` / `quarantineUntilDay` | Yes — decremented by tick; absolute ordinal | source-verified |
| `InventoryLotState.storageQuality` | Yes — absolute ordinal (`storedYearIndex*365+storedDay`) | source-verified |
| Ledger / term loans / scheduled payables / receivables | Yes — ledger persisted; due year-indexed | source-verified |
| `buyer standing` / `neighbour standing` / blacklist | Yes — no reset | source-verified |
| `NoticeState.yearIndex` | Yes — type field; observation uses it at top level | source-verified |
| Honey storage days | **No — resets to 1 on day 1** (F-02) | source-verified |
| `deepCompaction` 0.90 annual carry | **Not persisted** — alert only (F-03) | source-verified |
| Prior-year notice `date` | **Mislabelled current year** (F-04); `yearIndex` fallback (F-05) | source-verified |

## 730-day continuation

- `runner/dispatcher.ts#createSession` accepts `horizonEndAbsoluteDay`; `results.ts` schema bounds horizonDays at 3650; `advance_one_day`/sleep clamp to that absolute horizon.
- The engine clock arithmetic supports arbitrary yearIndex; `clockAtTick` and `assertClock` reconstruct yearIndex/day/phase from ticks, so a 730-day run is structurally supported.
- **Not executed.** The runtime 730-day determinism claim at seeds 2 and 3 is **Not verifiable** in this pass.

## Reproduction instruction (if a later pass is authorised)

Run one fixed-seed dispatcher session with `seed: "1"`, `horizonEndAbsoluteDay: 730`, standard opening, full observability, herd detail, baseline perturbation, and call `get_observation` before and after a day-365 boundary. Compare the field/ herd/ lot state ids and ledger balances for each row above, especially honey storage days and deep compaction. This is an instruction, not evidence.
