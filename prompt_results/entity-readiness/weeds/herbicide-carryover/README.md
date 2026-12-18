# herbicide carryover — FarmBench individual-entity readiness audit

Entity: **`herbicide carryover`** — a per-field soil residue (0..1) stamped by a
completed herbicide spray, decayed daily by soil organic matter, consumed by a
planting-time plant-back gate and by two live yield-quality factors.

Prompt: `prompts/plan-prompt/weed-02-herbicide-carryover.md`.
Report folder: `prompt_results/entity-readiness/weeds/herbicide-carryover/`.

This is a **source-verified** audit of the current working tree. No tests, no
fixed-seed dispatcher probe, no live model provider and no source/config/doc
edits were performed. Any prior report in this folder was read only after
current-source findings were formed and is treated as a historical lead.

## Persona and run record (planned, not probed)

| Knob | Recorded value | Evidence class |
|---|---|---|
| Seed | `1` (fixed; chosen, **not probed**) | planned-only |
| Ruleset / difficulty | `realism_v1` resolved by `resolveRunConfig`, canonical difficulty | source-verified (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | Canonical `createRun`: one 40-acre leased field `F-001` with two opening zones, 10-machine starting fleet, opening cash `STARTING_CASH_CENTS`, no carryover (`DEFAULT_HERBICIDE_CARRYOVER = 0`) | source-verified (`src/farmbench/engine/scenario.ts#buildStartingState` at line 540, `#baseField.acres = 40` at line 710; `src/farmbench/engine/application-constraints.ts#DEFAULT_HERBICIDE_CARRYOVER`) |
| Horizon | 365 days / 1,460 ticks, four phases per day; `advancePhase` rolls `yearIndex` at day 365 without resetting field state | source-verified (`src/farmbench/engine/clock.ts#advancePhase` lines 100–130; `src/farmbench/engine/agronomy.ts#AGRONOMY_TICKS_PER_DAY = 4`) |
| Probe authorization | None. The optional fixed-seed public-dispatcher probe was skipped; **runtime behaviour was not re-probed** | operator constraint |

## Overall verdict

**Overall: Partially functional.**

| Result | Verdict | Basis |
|---|---|---|
| Technical support | **Partially functional** — every static gate (exposure, availability, handler, engine mutation, Night/agronomy caller, state bounds, observation, ledger posting, invariant, year persistence) is source-verified as live; the `Executed` and `Repeatable` gates cannot be closed without a dispatcher probe | `source-verified`; no `runtime-probed` claim anywhere in this report |
| Economic viability | **Not verifiable** — carryover is a live settlement input (planting fitness and soil-memory yield factor) and weed/chemical passes post real ledger charges, but no fixed-seed 365-day persona run was executed and the declared carryover counterfactual is not in the published committed artifact | static evidence only; `committed-artifact` / `historical` where cited |

No stage is called **Fully functional**: under the prompt's strict rule a stage
needs the execution and repeatability gates, which a source-only audit cannot
close. This is a deliberate correction to the prior report in this folder, which
marked stages 1–7 "fully functional" on static evidence alone.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and state | Partially functional (static gates pass) | [stage-1-identity-and-state.md](stage-1-identity-and-state.md) |
| 2 | Dynamics and live callers | Partially functional (static gates pass) | [stage-2-dynamics-and-live-callers.md](stage-2-dynamics-and-live-callers.md) |
| 3 | Advisory separation | Partially functional (static gates pass; advisory gap open) | [stage-3-advisory-separation.md](stage-3-advisory-separation.md) |
| 4 | Control decision and economics | Partially functional (static gates pass; economics mismatch open) | [stage-4-control-decision-and-economics.md](stage-4-control-decision-and-economics.md) |
| 5 | Cross-season persistence | Partially functional (static gates pass) | [stage-5-cross-season-persistence.md](stage-5-cross-season-persistence.md) |
| 6 | Observation and alerts | Partially functional (static gates pass; disclosure gaps open) | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) |
| 7 | Failure modes and recovery | Partially functional (static gates pass; destructive mechanical path open) | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | Not verifiable (economics); invariants source-verified | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/soil.ts#decayHerbicideCarryover` (line 1338):
  `daily = min(0.5, 0.02 + organicMatterPct × 0.006)`,
  `current × (1 − daily)^days` — matches the prompt formula byte-for-byte.
- `src/farmbench/engine/agronomy.ts` lines 1493–1497 (live writer, `days = 1/4`
  per tick) and lines 1834–1843 (`#soilMemoryYieldFactor` consumer).
- `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet` (line
  438), `#carryoverPlantBackDays` (line 427), `#CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30`.
- `src/farmbench/tools/registry/field-work.ts` lines 320–360: live planning
  gate returning `PLANT_BACK_RESIDUE` with `requiredDays`/`elapsedDays`.
- `src/farmbench/engine/crop-completion.ts` line 856: plant-fitness penalty
  `1 − 0.15 × carryover` at planting settlement.
- `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` (line 701)
  bounds carryover to finite 0..1 and is called from `#assertStateInvariants`,
  itself called by `src/farmbench/engine/tick.ts#runTick` line 117.
