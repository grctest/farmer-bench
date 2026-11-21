# Stage 1 — Hiring

Intended behavior: the agent builds a large crew through a seeded hire market, with onboarding ramp, morale, training and workers' compensation. The docs describe hired hands as real schedulable capacity and the hire market as setting hired skill (`lat.md/machinery-labor.md#Hiring, morale, and comp`, `lat.md/machinery-labor.md#Labor`, `lat.md/scheduler.md#Crew capacity caveat`).

## What works now

- **`hire_worker` is exposed and functional.** `src/farmbench/tools/registry/labor.ts:70-383` registers it with a closed schema, and it posts a real hiring cost to the ledger and debits cash (`:323-357`). The description now names all valid roles including `foreman` (`:79`) and `validRoles` includes it (`:87-100`), so CF-2's documentation half is closed.
- **Hire-market depth and surge bind.** `get_hire_market` (`labor.ts:483-539`) is a read-only tool that derives the week from the clock and returns `hireMarketPoolSize` plus each `hireMarketCandidate`. `hire_worker` calls the same helpers (`:120-137`) and uses `marketCandidate.skill`/`reliabilityScore` when the caller passes `index` but no explicit skill (`:138-141,187-196`). Engine side: `src/farmbench/engine/labour-management.ts#hireMarketPoolSize` (`:570`) and `#hireMarketCandidate` (`:668`); surge cost via `#hireSurgeMultiplier` (`:565`). CF-4 is fully fixed. **Seed-1 probe:** `get_hire_market` returned `poolSize: 12`, candidate 0 `skill 0.95`; `hire_worker({role:'foreman',index:0})` produced `skill 0.95`.
- **Onboarding ramp is now calendar-aware.** `planChore` uses `onboardingPhaseForDay(state.clock.day)` (`src/farmbench/engine/task-assignments.ts:137-157,711-714`) instead of the fixed `'field'` phase that v1/v2 flagged. `onboardingRampDays` still gates the `ONBOARDING_HOURS_MULTIPLIER` (`:718`), and the probe showed `onboarding: true` for a skill-0.6 hand.
- **`fire_worker` releases capacity** by setting `employed: false` (`labor.ts:627-670`); with `capacityResourcesForState` deriving crew from employed hands, firing lowers schedulable slots on the next readout.
- **Morale, training, compensation and comp premium are real state changes.** `jobSatisfaction` and morale drift are computed in `src/farmbench/engine/labor-system.ts:650-666`; `trainWorker` is at `src/farmbench/engine/labour-management.ts:464`; workers' comp premium is posted on payroll (`src/farmbench/tools/registry/labor-payroll.ts:58-59,85-103`) and injury claims post to insurance/cash in the Night snapshot (`src/farmbench/engine/labor-system.ts:793-836`).
- **Headcount and wage bands are enforced** (`labor.ts:83-85,154-168`), and `crewHint`/`crewStrategyHint` point a fresh farm at `hire_worker` (`src/farmbench/engine/labour-management.ts:129-140`).

## What is broken or missing now

- **CF-5 residual — reported resignation risk does not drive attrition.** `moraleBand` and `resignationRisk` now live in `src/farmbench/engine/crew-morale.ts:5-15` (re-exported by `labour-management.ts:38-43`) and are surfaced to the agent through `workerPerformanceReport` (`src/farmbench/engine/worker-performance.ts:283-307`; probe: `resignationRisk: 0.05` for a fatigued/late-pay hand). But the actual Night quit lottery in `src/farmbench/engine/labor-system.ts:70-73,722-744` still rolls `draw < QUIT_PROBABILITY` (0.05) only when `morale <= QUIT_MORALE_FLOOR` (15). Late pay raises the *displayed* risk (`resignationRisk(fatigue, payLate)` adds 0.25) but does not raise the real quit chance, and `jobSatisfaction` (`labour-management.ts:55-67`) does not read payroll lateness. An agent that keeps payroll current sees a falling risk number, but the simulation's quits are unchanged.
- **Morale bands are published in the docs but not used by the Night pass.** `moraleBand` has no caller in `labor-system.ts`; it is only used in the read path.

## Exact fixes

- In the Night quit roll (`src/farmbench/engine/labor-system.ts:722-744`), replace the fixed check with the shared helper: `const risk = resignationRisk(updated.fatigue, (state.labour?.payrollOverdueDays ?? 0) > 0);` and use `if (isNight && employed && (morale <= QUIT_MORALE_FLOOR || drawMorale < risk))` with a seeded draw on the existing `labour` stream. Keep `QUIT_PROBABILITY` as the cap, not the sole driver. Add a regression test that a late-pay state produces more quits than an otherwise identical current-pay state over a fixed seed.
- If `moraleBand` should gate anything, call it in `runNightDomainPasses` (`labor-system.ts:534-556`) or delete the claim from `lat.md/machinery-labor.md#Hiring, morale, and comp`; today it is read-only telemetry.
- No fix needed for CF-1/CF-2/CF-4: preserve `get_hire_market`, the `index` binding in `hire_worker`, `promote_worker`, and `capacityResourcesForState` as they are.

**Stage verdict:** exposed, reachable, functional. Hiring, hiring-market quality, onboarding and comp all mutate real state. The only residual is that attrition telemetry and attrition mechanics disagree (CF-5).
