# Stage 4 — Enforcement

The decisive question: does lay-up actually protect machines through winter? It does not. `laidUp` is a write-only seam. No system, tool, invariant, settlement path, or test reads it, and there is no cold-damage mechanic for an unlaid-up machine to be protected from. [[lat.md/machinery-labor#Machinery, labor, and stores#Machinery wear]]

## What works

- The mechanic persists a real, auditable trail in `realism_v1`: the ledger posting at `src/farmbench/engine/machinery-system.ts:820-837`, the machine seam at `:838-849`, and the `MACHINE_LAID_UP` notice at `:850-862`.
- The notice reaches the observation layer: `buildObservation` includes the tail of `state.notices` (`src/farmbench/engine/observe.ts:1006-1021`, cap at `:42`), so a human/model can see that the engine claims a machine was laid up.
- A comparable enforcement pattern exists for irrigation: `burstPipeOutcome` (`src/farmbench/engine/water-rights.ts:572-585`) charges `BURST_PIPE_REPAIR_COST_CENTS = 65_000` (`:536`) to an unwinterised, overdue system on a cold snap, and `applyWinteriseCompletion` (`:609-633`) stamps the field so the Night check stands down. This proves the engine can enforce a winter-prep deadline when one is designed.

## What is broken or missing for an AI agent

- **`laidUp` has no reader (F-02).** The only source occurrences of `laidUp`/`layUpYearIndex`/`layUpDay` are the type declaration at `src/farmbench/engine/state/land-state.ts:71-80`, the guard and write at `machinery-system.ts:812,844-846`, and the comment at `:783`. No consumer branches on the flag. A laid-up machine and an unlaid-up machine behave identically on every subsequent tick.
- **No winter damage to avoid.** There is no cold-soak condition loss, no frozen-start failure tied to lay-up, and no spring inspection consequence. `applyMachineWear` is driven only by work hours; idle machines never degrade. The documented `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:642-648`, 25% for summer fuel in freezing weather) is imported only by `tests/unit/engine/machinery-09-gaps.test.ts:19,376-378` and has no production caller.
- **No enforcement helper wired.** `winterisationDue` (`src/farmbench/engine/calibration.ts:157-166`) is also uncalled. The only live cold consequence is the +0.05 breakdown add-on at `machinery-system.ts:124-130`, which keys off `winterDiesel` (fuel grade) and active work — not `laidUp`.
- **No state invariant or test.** No invariant in `src/farmbench/engine/state/` validates lay-up stamps, and no test under `tests/` references `MACHINE_LAY_UP`, `laidUp`, or `layUpDay`. The helper is therefore free to regress unnoticed.
- **Notice is advisory only (F-04).** `MACHINE_LAID_UP` is not in `noticeEnablingTool` (`observe.ts:2165-2179`) and no alert source mentions storage. The notice says storage happened; it never says what would have gone wrong otherwise.

## How to fix

- Add a real consequence: a seeded, bounded spring-start/cold-soak check that reduces `condition` (and/or sets `outOfService` with `readyTick`) for machines left unstored through a freezing-season window; gate it on `laidUp === true` plus `layUpYearIndex` so a stored machine stands down exactly as `burstPipeOutcome` does for irrigation.
- Wire `coldStartFailureRisk` (`machinery.ts:642-648`) into that path, replacing the current 5%-only model with one documented curve; keep `winterDiesel` as a separate fuel-grade modifier.
- Add an invariant in `src/farmbench/engine/state/invariants.ts` (or a lay-up-specific invariants module) validating `layUpYearIndex`/`layUpDay` against `clock`, and a seeded integration test asserting that a laid-up machine keeps condition while an unlaid-up peer loses it over a freeze.
- Emit a `MACHINE_COLD_DAMAGE` notice with `enablingTool: 'repair_machine'` and add `MACHINE_LAID_UP` to `noticeEnablingTool` so the storage notice points to a real consequence.

## Evidence

Source-verified: `src/farmbench/engine/machinery-system.ts:124-130,783,807-865`; `src/farmbench/engine/state/land-state.ts:71-80`; `src/farmbench/engine/machinery.ts:642-648`; `src/farmbench/engine/calibration.ts:157-166`; `src/farmbench/engine/water-rights.ts:536,572-585,609-633`; `src/farmbench/engine/observe.ts:42,1006-1021,2165-2179`; `tests/unit/engine/machinery-09-gaps.test.ts:19,373-378`; no `laidUp` match anywhere in `tests/`. Runtime probe unavailable (environment EIO / no `bun`), see folder README.
