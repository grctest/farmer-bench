# 03 — Vertebrate pest and wildlife crop protection

FarmBench models insect pests, pathogens and weeds in detail, but it has no credible representation of **vertebrate crop depredation** — deer, geese, crows, rodents, rabbits, raccoons — or the physical protection measures farmers use against them. This is a clear crop-care gap with a strong agentic decision surface.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/wildlife.ts` adds seeded per-species pressure, an opt-in field seam, four control profiles with persistence and habituation, paid scouting/protection tools, bounded observations, agent alerts, a `crop_damage` complaint kind, and invariants. The damage factor feeds `fieldPestQuality` as an optional trailing factor and is exactly 1 when the seam is absent, so standard-rule golden hashes are unchanged. See `lat.md/precision-agronomy.md#Vertebrate pests` and `tests/unit/engine/wildlife.test.ts`.

Not yet implemented from the sketch below: catalog-backed profiles (profiles are currently code-level like `BENEFICIAL_PROFILES`), dedicated work-order operations, and automatic community complaints. Those are follow-ups; the rest of this document describes the original design intent.

## What exists today

- Pest and disease pressure from degree days, leaf wetness and treatment decisions — `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/crops.md#Yield and harvest` (`pestPressureComponents`, `diseaseSeverityYieldFactor`).
- Beneficial-insect releases that suppress named pest guilds — `lat.md/precision-agronomy.md#Beneficial insects`.
- Weed seedbank, herbicide carryover and mechanical weed-control economics — `lat.md/crops.md#Soil`, `lat.md/compliance-trade.md#Application label checks`.
- Infrastructure assets including fences and gates with condition and failure — `lat.md/land-water.md#Farm utilities` (`INFRASTRUCTURE_ASSET_KINDS`, `failedInfrastructureKinds`).
- Predation appears only on the **livestock** side, via housing/pasture bands (`lat.md/community-welfare.md#Housing and pasture`), not as crop damage.

There is no `wildlife` RNG stream, no depredation damage factor in yield, and no tools for scouting tracks, installing exclusion fencing, netting, repellents, or hiring a wildlife-control operator.

## The gap

Real farmers routinely decide whether vertebrate pressure justifies action:

- **Detection and identification** — scouting for tracks, droppings, browse lines, burrows, or bird flocks; distinguishing species because the correct response differs.
- **Exclusion** — installing/repairing deer fence, netting fruit trees, row covers, grain-bin rodent proofing, and maintaining electric fences.
- **Deterrence** — repellents (chemical, olfactory, visual), scare devices, dogs, propane cannons, and rotating tactics to avoid habituation.
- **Lethal control** — where legal, but with licensing, recordkeeping, and neighbour/community consequences.
- **Habitat manipulation** — mowing field margins, removing attractants, managing water sources; this interacts directly with `assign_task` chores already in `lat.md/machinery-labor.md#Labor`.
- **Damage timing** — the same number of deer-days at emergence vs. harvest has very different yield impact, analogous to the stage-weighted ET deficits already modelled in `lat.md/crops.md#Planting timing and weather losses`.
- **Neighbour externalities** — drives and fencing can shift damage onto neighbours, feeding `communityStanding` (`lat.md/community-welfare.md#Community standing`).

## Why it matters for an AI agent

Wildlife pressure is a *partial-observability / threshold* problem: the agent must pay for scouting or sensors, infer pressure from noisy signs, decide whether economic thresholds are met, and choose among exclusion, deterrence, or tolerance. FarmBench already has the machinery for exactly this shape of decision in `lat.md/precision-agronomy.md#Scouting` and `lat.md/precision-agronomy.md#Pest pressure`; vertebrate pests reuse it with almost no new conceptual work.

## Implementation sketch

1. **Catalog (`lat.md/catalog-loaders.md`)**: add a `wildlifeProfiles` table — species, affected crops/stages, damage per animal-day, attractants, effective controls, habituation rate, control costs, and legal flags.
2. **State seam (`lat.md/state-seams.md`)**: optional `wildlife` seam per field/zone with pressure by species, sign observations, installed controls with install day and condition, and a bounded sighting history.
3. **RNG stream (`lat.md/simulation.md#Determinism`)**: dedicate a `wildlife` stream; draw animal-days by seed/field/day, modulated by habitat and season, so replays stay bit-identical.
4. **Damage model (`lat.md/crops.md#Yield and harvest`)**: add `wildlifeDamageFactor` as another 0–1 multiplier alongside `waterStressFactor` and `hailDamageFactor`, stage-weighted and reduced by installed controls; also affect fruit quality (catapult) and grain spillage post-harvest.
5. **Scouting (`lat.md/precision-agronomy.md#Scouting`)**: add `scout_wildlife` using `scoutingTruth`, `scoutingObservation`, `scoutingCostCents` and `scoutingOwnerHours` — the existing cost/owner-time pattern transfers directly.
6. **Work orders (`lat.md/scheduler.md#Work orders`)**: `install_fence` (reuse infrastructure assets), `deploy_netting`, `set_repellent`, `mow_margin`, `hire_wildlife_control` (reuse `bookContractor` in `lat.md/machinery-labor.md#Contractor capacity`).
7. **Tools (`lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-plumbing.md#System tool groups`)**: `scout_wildlife`, `manage_wildlife_control`, `get_wildlife_pressure`, wired into `fieldWorkToolEntries`/`infrastructureToolEntries`.
8. **Observation (`lat.md/tools.md#Observations`)**: surface high-pressure alerts and failed fences as critical alerts so `shouldWakeEarlyForAlerts` (`lat.md/engine-support.md#Zones and spatial readers`) can interrupt multi-day sleep.
9. **Community (`lat.md/community-welfare.md#Community standing`)**: add a `wildlifeComplaint` kind to `COMMUNITY_COMPLAINT_KINDS` when control shifts damage or creates noise.
10. **Validity (`lat.md/validity.md#Calibration and performance`)**: calibrate damage per species/crop and add an exploit probe proving that doing nothing is not dominant in high-pressure seeds.

## Accelerators

- `lat.md/precision-agronomy.md#Beneficial insects` is a near-exact template: a bounded paid field record with an optional trailing damage factor that leaves runs without the record bit-identical.
- `lat.md/land-water.md#Farm utilities` already has fence/gate condition and failure semantics — wildlife exclusion can attach to that asset inventory rather than inventing new state.
- `lat.md/engine-support.md#Timing and task assignment` already grades chore instructions and rolls attendance; `mow_margin` and `deploy_netting` can be delegated chores with instruction quality scoring.

## Acceptance signals

- In a high-pressure seed, an agent that scouts and installs exclusion fencing keeps a materially higher NAV than one that ignores signs.
- Wildlife controls degrade/habituate over time, so a one-time spend is not permanently dominant.
- Standard-rule runs with no wildlife catalog entries or state remain hash-identical.
