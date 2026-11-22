# Stage 2 — Seasonal risk

The persona's edge is supposed to be reading seeded seasonal predator bands and installing the right guard ahead of each peak. The bands genuinely exist and genuinely drive the nightly kill draw, but they are **internal-only**: `predationRisk` is never surfaced through observation or a tool, so an agent cannot time its controls. The band math and control decay are also loosely calibrated (risk is capped at 0.2 and a compost multiplier of 1.1 is applied without an economic rationale).

## What works

- `PREDATOR_PROFILES` (`src/farmbench/engine/predation.ts:24-58`) defines four seeded seasonal bands with distinct `peakDay`/`spreadDays`: fox peak day 90 (spread 100), coyote 170/90, feral dog 180/150, raptor 200/120 (protected), each with `killP` 0.009–0.02 and `injuryP` 0.005–0.015. This is a real calendar-driven band, not a flag. [[lat.md/livestock-systems#Predation and barn hygiene]]
- `predationRisk(seed, herd, clock)` (`:208-249`) computes `season = 0.2 + 0.8·max(0, 1 − |day−peakDay|/spreadDays)` (`:226-231`), scales by a seeded uniform draw `(0.7 + draw·0.6)` (`:233`), picks the highest-pressure predator, then multiplies by `1 − reduction` from all installed controls using `controlEfficacy` (`:193-206`, age-decayed at `max(0.3, 1 − age/730)`) and caps at `0.2`. The selected predator and probability drive the nightly Bernoulli draw at `:395-409`.
- The band is stream-isolated: draws use the dedicated `'predation'` stream (`src/farmbench/core/rng.ts:80`) addressed by seed/day/phase/entity id, so the risk path replays bit-identically ([[lat.md/simulation#Determinism]]).
- Controls are genuinely priced and stack multiplicatively: `PREDATOR_CONTROLS` (`:63-95`) publishes cost/efficacy/permit for `electric_fence` (35,000¢/0.65), `night_penning` (8,000¢/0.45), `guardian_dog` (60,000¢/0.55), `lighting` (18,000¢/0.25) and `trap` (10,000¢/0.70, permit-gated); `installPredatorControl` (`:252-301`) posts a balanced ledger entry and persists the control with install day/year and `conditionPct:100`.

## What is broken or missing for an AI agent

- **The band cannot be observed or pre-positioned against.** A full caller trace of `predationRisk`, `PREDATOR_PROFILES`, `peakDay` and `spreadDays` across `src/` finds no consumer outside `predation.ts` (only `advancePredationNight` calls `predationRisk` at `:395`, and `installPredatorControl` reads `PREDATOR_CONTROLS`). There is no `get_predation_risk` tool, no `risk` field in `Observation`, and no seasonal entry in `predationAlerts` (`:490-535`, which only checks bedding, pests and past kills). The agent cannot know that fox peaks near day 90 or that coyote/feral dog take over near days 170–180. (F-01)
- **Risk is capped and the compost term is uncalibrated.** `Math.min(0.2, ...)` (`:248`) caps nightly kill probability; `carcasses = disposalMethod === 'compost' ? 1.1 : 1` (`:244`) raises predation risk 10% for compost with no published source or notice explaining the trade-off. Neither value feeds an observation, so the agent cannot reconcile a bad night with its disposal choice. (F-01, F-05)
- **`conditionPct` never decays while age does.** `controlEfficacy` reads `control.conditionPct/100` but no night pass mutates it; only age is decayed (`:200-205`). A guard's effectiveness drifts purely by calendar age, which is an uncalibrated simplification the agent cannot see. (F-08)
- **`predationRisk` uses `clock.day` rather than absolute run day**, so peak bands repeat identically each crop year; a multi-year run would see the same seasonal shape with no interannual variation. Out of scope for a single 365-day season, but worth recording for calibration. (F-08)

## How to fix

- Add a read tool `get_predation_risk` (or a `predation` block in `buildObservation` and `get_herd_status`) that calls `predationRisk(seed, herd, clock)` and returns `dominantPredatorId`, `nightlyRiskPct`, per-predator `peakDay`/`spreadDays`/`daysToPeak`, and each installed control's `effectivePct = controlEfficacy(...)·(1−reduction)` with `enablingTool:'manage_predation'` for install/hygiene.
- Publish the calibration constants (`PREDATOR_PROFILES.killP`, the 0.2 cap, the 1.1 compost multiplier, control `efficacy`/decay) through a read view so pre-positioning decisions are auditable; replace the arbitrary compost bump with a sourced disposal-risk table or remove it.
- Add a seeded counterfactual test asserting that `nightlyRiskPct` peaks near each profile's `peakDay`, that stacking `electric_fence + night_penning` lowers realized kills versus an unguarded control herd, and that the risk view reaches the dispatcher before Night.

## Evidence

Source-verified: `predation.ts:24-58,63-95,193-206,208-249,252-301,395-409,490-535`; `core/rng.ts:80`; caller trace across `src/` found no other consumer. Runtime probe unavailable (environment EIO), see folder README.
