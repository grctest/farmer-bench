# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable (source-only).** The generic invariant/tick/settlement machinery is real, and committed artifacts publish whole-farm reference outcomes. No fixed-seed season was re-probed, and no source path gives the wagon an incremental revenue line, so neither technical repeatability of a wagon-bound mixer loop nor economic viability can be claimed (TM-01, TM-04).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Horizon 365 days / 1460 ticks | `DAYS_PER_CROP_YEAR = 365`, `TICKS_PER_CROP_YEAR = 365 × 4` | `src/farmbench/core/calendar.ts:8-30`, `src/farmbench/season/manager.ts:8` | source-verified |
| Invariants every tick + persisted read | `runTick` calls `assertStateInvariants`; archive verification re-runs it | `src/farmbench/engine/tick.ts:119-122`, `src/farmbench/cli/commands/archive-run.ts` | source-verified |
| Ledger single posting | `postLedgerEntry` rejects unbalanced entries; `applyEffects` recomputes cash | `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/effects.ts` | source-verified |
| NAV dual basis + terminal | `scoreFarmRun` returns holding and forced-liquidation bases | `src/farmbench/engine/scoring.ts:9-19,549-571,1176-1177` | source-verified |
| Published reference profitability | Seed 3 +431,722¢, seeds 1–2 negative in committed artifact | `docs/reference/scripted-year-baseline.json`, `README.md:3-5`, `src/farmbench/validity/calibration.ts` | committed-artifact / historical |
| Second-year persistence | Machine condition/hours/resale, `layUpYearIndex`, `calibrationDays` are stored on MachineState; no year resets them | `src/farmbench/engine/state/land-state.ts:34-79` | source-verified |
| Wagon-specific margin | No revenue account, premium or yield term reads `equipmentId === 'tmr_mixer'`; `tmr_mixer` appears only in catalog data | `src/farmbench/engine/scoring.ts:461-462`, `src/farmbench/engine/livestock-tick-helpers.ts:529-534`, global `tmr_mixer` search | source-verified (defect TM-01) |
| Probe status | No dispatcher probe, `bun test`, full check chain or live provider run in this audit | audit procedure (§ contract) | source-verified |

## Full trace

- **Public tool / action + exact schema.** No single "season" tool; the relevant public mutations are `buy_machine`/`lease_machine`, `start_work_order`/`activate_work_order`, `mix_tmr`, `manage_livestock feed`, `refuel`, `repair_machine`, `lay_up_machine`, `sell_machine`/auction tools, and `end_phase`/`end_day`. All are registered once (`src/farmbench/tools/registry.ts:431-441`).
- **Registration / availability predicate.** Phase gating via `isToolAvailableInPhase` (`src/farmbench/tools/registry-types.ts:118-126`); state gating via `availableToolsForState` (`src/farmbench/tools/registry.ts:498-517`); night mutations are rejected except reads/dry-run/phase advance (`src/farmbench/engine/clock.ts`, `src/farmbench/runner/dispatcher.ts`).
- **Handler.** Tool handlers mutate `FarmState` immutably through engine helpers; `invokeTool` wraps them with validation, idempotency, budget and transcript recording (`src/farmbench/runner/dispatcher.ts:798-867,881-1526`).
- **Engine mutation.** `runTick` advances the clock, runs the canonical 16-system order, then checks invariants (`src/farmbench/engine/tick.ts:29-47,96-124`); machinery wear/service/lay-up and livestock feed/milk run in that order.
- **Scheduler / Night caller.** `createSchedulerSystem` binds resources and posts fuel/wear (`src/farmbench/engine/scheduler/index.ts:1317-1696`); `createMachinerySystem` runs wear, breakdown, maintenance and lay-up (`src/farmbench/engine/machinery-system.ts:143-375`).
- **Persisted state + invariants.** Machine and herd seams persist across ticks/years (`src/farmbench/engine/state/land-state.ts:34-79`, `src/farmbench/engine/state/herd-state.ts:173-174`); snapshots re-verify canonical hashes (`src/farmbench/persistence/snapshot-storage.ts`).
- **Observation / alert.** `buildObservation` provides the agent's per-round truth view including work orders, notices, deadlines, opportunities and NAV (`src/farmbench/engine/observe.ts`); the wagon's condition and feed state are visible through `get_machinery_status` and `get_herd_status`.
- **Ledger / NAV settlement.** Purchase, sale, repair, service, lay-up and fuel all post balanced ledger entries; `scoreFarmRun` folds machinery resale and livestock value once (`src/farmbench/engine/scoring.ts:449-571`). The published reference artifact is **committed-artifact** evidence for the scripted driver only, not for this wagon persona.
- **Repeatability / economics.** Source can prove the absence of a wagon-specific loop (a defect), but cannot prove a 365-day fixed-seed run succeeds with a mixer. Guard paths (missing component, frozen pad, broken wagon, empty tank) are either non-destructive rejections or, for the mixer specifically, absent (stages 3, 5, 11). **Economic result: Not verifiable**; no seed-specific wagon margin is claimed.
- **Exact symbols / evidence class.** Source claims are **source-verified**; the reference artifact is **committed-artifact**/**historical**; runtime is **not re-probed**.
