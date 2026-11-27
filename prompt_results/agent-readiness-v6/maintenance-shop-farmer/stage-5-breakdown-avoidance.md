# Stage 5 — Breakdown avoidance (maintenance-shop farmer)

**Stage verdict: Partially functional.** Wear, hazard, grounded state and cold-start risk are live inside `createMachinerySystem`, with `realism_v1`-specific odometer/lay-up concerns expressed under different symbols. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset (and `realism_v1` separately), horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `applyMachineWear` | engine helper | `src/farmbench/engine/machinery.ts:232`, called by `createMachinerySystem` | condition/hours decrement from active work | Night system | grounded-state notices | source-verified |
| `breakdownHazard` | engine helper | `machinery.ts:266` | seeded hazard from condition + hours | Night roll | source-verified |
| `rollBreakdown` | engine helper | `machinery.ts:340` | seeded breakdown decision | Night | paused order names `repair_machine` + `activate_work_order` in observation | source-verified |
| `machineGrounded` | engine helper | `machinery.ts:578`; `GROUNDED_CONDITION` :509 | grounded gate | Night | status reads | source-verified |
| `machineFuelBurnL`, `coldStartFailureRisk` | engine helpers | `machinery.ts:1280,1307` | fuel/calibration exposure | Night | fuel notices | source-verified |
| `machineryNeglectUpliftWithLedger` | engine helper | `machinery.ts:1743` | `realism_v1` deferred-upkeep uplift | Night | — | source-verified |

## Complete trace

`createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:217`) is the single dependency-bearing caller: it advances wear against active work, folds fuel/terrain/calibration uplifts into `breakdownHazard`, rolls seeded breakdowns, and sets grounded/laid-up state. Paused orders are not auto-resumed; observation publishes the enabling tools. `ppeHazardFactor` (`src/farmbench/engine/labour-compliance.ts:168`) also folds PPE availability into the breakdown hazard at `machinery-system.ts:368`, so this stage shares a safety seam with the PPE persona.

Stale citations: prompt-cited `applyMachineOdometer` and `applyMachineLayUp` are absent; `MACHINE_LAY_UP_NOTICE` is present at `machinery-system.ts:1458` with value `'MACHINE_LAID_UP'`. The `realism_v1`-only behavior is concentrated in `machineryNeglectUpliftWithLedger`; `standard` uses a proxy/opt-in path rather than the same odometer seam.

## Findings raised in this stage

- **MSH-13 (Low, continued):** three prompt-cited symbols are stale; re-derive from the current owners above.
