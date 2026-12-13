# Deer pressure (`deer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/wildlife-01-deer.md`
Target: `prompt_results/entity-readiness/wildlife/deer/`
Evidence base: **source-only**. No dispatcher probe, test suite or model provider was run.
Probe configuration reserved but **not executed**: seed `farmbench`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. Runtime behavior is "not re-probed".

## Overall verdict

**Partially functional.**

Deer is a seeded seasonal vertebrate pressure (`WILDLIFE_PROFILES.deer`, `wildlife.ts` 34-45: peak day 210, spread 150, vulnerable 0-365, 0.045 damage/animal-day), drawn from the `wildlife` RNG stream per field/day (`wildlifePressure`, 204-228), gated by the economic threshold floor (`economicThresholdForSpecies`, 322-343), applied to yield through `wildlifeFieldFactor` (`wildlife.ts` 506-533) into `fieldPestQuality` (`agronomy.ts` 1693), suppressed by priced controls (`WILDLIFE_CONTROLS` 96-136, `installWildlifeControl` 669-777), bounded by state invariants (`invariants-extra.ts` 549-577) and disclosed by `scout_wildlife`/`get_wildlife_status` and `wildlifeAlerts`. Two High defects (DR-01: scouting can charge cash and claim activation while recording nothing; DR-04: control payback is priced on an exposure-days math the damage path does not use) and one Medium (DR-02) keep it from fully functional. Economic viability is **not established**; no fixed-seed run was performed.

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-1-identity-and-profile.md](stage-1-identity-and-profile.md) |
| 2 | Seeded seasonal pressure | Fully functional | [stage-2-seeded-seasonal-pressure.md](stage-2-seeded-seasonal-pressure.md) |
| 3 | Economic threshold floor | Fully functional | [stage-3-economic-threshold-floor.md](stage-3-economic-threshold-floor.md) |
| 4 | Live damage path | Fully functional | [stage-4-live-damage-path.md](stage-4-live-damage-path.md) |
| 5 | Control installation | Partially functional | [stage-5-control-installation.md](stage-5-control-installation.md) |
| 6 | Observation and alerts | Partially functional | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) |
| 7 | Failure modes and recovery | Fully functional | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | Not established (economics); technically supported | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| DR-01 | High | `scout_wildlife` charges the scouting fee and reports `seamActive: true`/`damageModelActivated` even when `recordWildlifeObservation` records nothing (all-zero draw on an unseamed field returns the input state). |
| DR-02 | Medium | `install_wildlife_control` silently creates the wildlife damage seam on an unscouted field, and its payback gate then reads hidden seeded pressure that the agent has never seen. |
| DR-03 | Low | The economic threshold is applied inside the damage path, so damage is a step function: zero just below the floor, full pressure x rate at it. |
| DR-04 | High | `economicThresholdForSpecies`/`wildlifeTreatmentDecision` multiply the daily damage rate by up to 120 exposure days and a fixed 100,000c/acre crop value, while `wildlifeFieldFactor` applies the daily share once; thresholds and preventable loss are inflated (up to ~120x), so controls are recommended that cannot repay. |
| DR-05 | Low | No alert fires for expiring controls or stale observations; `wildlifeAlerts` only fires on a fresh observation at >= 0.3. |

Details and fixes: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
