# Findings and fixes — graze-rest parasite-load farmer

All findings are **source-verified** by direct reads of current `src/` on 2026-11-28. No dispatcher runtime probe was authorized; no `runtime-probed` claims. Severity per prompt §5 (core-loop blocker = High, partial/hidden state = Medium, local drift = Low). Every finding has an exact file/symbol fix and positive/negative regression scenarios.

## G-F1 — HIGH — Paddock parasite load is persisted but never read by the herd tick

**Finding.** `grazing.ts:275-278` accumulates load and `:342-345` decays it; `housing.ts:113,372-377,545` validates/decays it; `tools/registry/housing.ts:68,99,506,531,624` publishes it. Exhaustive search finds **no consumer** in `livestock-tick.ts`, `livestock-husbandry.ts`, `livestock-health.ts`, `livestock-detail-tick.ts` or `scoring.ts`. The live drench programme (`livestock-husbandry.ts#drenchEfficacy:865-906`, `herd-work.ts:342-375`, `tools/livestock/registry-livestock-parasites.ts:35-183`) is driven by a seeded FEC draw scaled by condition (`:60-63`), not by paddock load. So load cannot change intake, condition, health or NAV: a persisted-and-validated number with no priced consequence — exactly the suspected dead/advisory seam.

**Fix.** Add `parasiteLoadForHerd(state, herd)` in `src/farmbench/engine/livestock-husbandry.ts` that reads the persisted `parasiteLoad` of the herd's assigned paddock (from `state.housings.paddocks`) and returns a bounded intake/health multiplier; consume it next to `heatIntakeFactor` in `engine/livestock-tick.ts:236-239` (and the detail tick), feed the result into the state the sale gate and `scoring.ts#computeNav` already read, and publish `paddockParasiteLoad` + the next enabling `manage_livestock action=drench` tool in `observe-alerts.ts` herd rows.

**Positive regression.** A herd on a paddock at load 0.8 has lower intake/condition than the same herd on a rested paddock at load 0.05, and terminal NAV differs.
**Negative regression.** A paddock whose load decays to the floor restores baseline intake; no health change may occur when no paddock is assigned; a caller-supplied load label is ignored.

## G-F2 — MEDIUM — FEC/drench enabling path is disconnected from grazing history

**Finding.** `registry-livestock-parasites.ts#fec_test` (`:35-101`) derives burden from `uniform(...)*1500*(1-health/200)`; `drenchEfficacy` needs `fecEpg >= 200` and a fresh FEC within `FEC_VALID_DAYS`. Nothing passes accumulated graze days or paddock load into the test. The agent cannot respond to the load it can see.

**Fix.** Seed the FEC draw's expected value with the herd's assigned-paddock load from G-F1 (e.g. `burden *= 1 + 2*load`) while keeping the seeded roll, and include the paddock id in `programme_status` data so the agent can target the intervention.

**Positive regression.** Two herds with identical seed/health but loads 0.05 vs 0.8 produce materially different FEC/drench advice.
**Negative regression.** No FEC/drench fee or withdrawal is posted when no paddock load or no herd exists.

## G-F3 — LOW — Decay floor and days-to-floor not named or published

**Finding.** `grazing.ts#restPaddockGrowth` floors at `Math.max(0, ...)` (`:342-345`) and decays geometrically, so it approaches zero asymptotically; `housing.ts#extendPaddockRest` reaches zero linearly (20 days at 0.05/day). There is no named floor constant or observation field telling the agent when a paddock is "clean".

**Fix.** Publish `parasiteLoadFloor` and `daysToClean` (derived from `PARASITE_DECAY_PER_REST_DAY`) in `tools/registry/housing.ts` paddock rows; keep both decay curves but document which one the rotation tool consumes.

**Positive regression.** After enough rest days the readout reports load 0 and the health penalty from G-F1 disappears.
**Negative regression.** A one-day rest cannot zero a 0.8 load; a forged `parasiteLoad` input is rejected by `assertPaddock`.

## Now-fixed / resolved

- **None.** The prompt's suspected seam is current. What *is* live and **not** a finding: gain/decay constants and callers (stage 2/3), paddock validation and readouts (stage 1), and the FEC→drench→withdrawal programme itself (`herd-work.ts`, `registry-livestock-parasites.ts`) — it is real, but it is not driven by paddock load. Committed artifacts from earlier audits were not used to establish status.
