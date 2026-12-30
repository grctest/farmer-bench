# 01 — Orientation

Stage 1: can an AI agent read the calendar, seasonal predator band, herd exposure and housing/hygiene state from the public tool surface?

## What exists

- **Calendar and phase clock.** Four phases per day; night is non-interactive. `get_observation` publishes the clock and `advance_one_day` / `end_phase` move it. ([lat.md/simulation.md](../../../lat.md/simulation.md), [lat.md/simulation.md#Phase clock](../../../lat.md/simulation.md))
- **Herd inventory.** A default run starts with `H-001`, 60 layers worth 48,000c (`src/farmbench/engine/scenario.ts#LIVESTOCK`). `get_herd_status` and `get_observation` both list the herd.
- **Predation health block in observation.** For a herd whose `predation` seam exists, `get_observation`'s herd block publishes `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak` and `historicalEvents` (`src/farmbench/engine/observe-views.ts#projectHerdBlocks`, lines ~6546–6555).
- **Predation tool.** `manage_predation` (`src/farmbench/tools/registry/predation.ts#predationToolEntries`) covers `register`, `risk`, `status`, `install`, `assign_guardian`, `dispose`, `hygiene` and is phase-gated `M/A/E`.

## What is broken or missing

1. **The predation seam is opt-in and invisible until the agent guesses to register it.**
   - Before `manage_predation action=register`, `get_observation`'s herd block has **no** predation keys at all (probe P1: `obs0.herds[0].predationRiskBand === undefined`), and `manage_predation action=risk` returns `{"risk": []}`. `action=hygiene` / `action=install` return bare `NOT_FOUND` with no `enablingTool: manage_predation action=register`.
   - Nothing in `get_livestock_guide`, the observation alerts or the herd status tells the agent that the predation domain exists or that a herd must be enrolled.
   - **Fix:** make `manage_predation action=risk` and `action=status` list unregistered herds with `enrolled: false` and `enablingTool: 'manage_predation action=register'`; add the same hint to the `NOT_FOUND` branch in `src/farmbench/tools/registry/predation.ts`; add a `predation` row to `get_livestock_guide`.

2. **`get_herd_status` publishes a different `predationRiskBand` than the observation.**
   - `get_observation` computes the band from `predationRiskBand(predationRisk(...))` (probability-based) via `src/farmbench/engine/observe-views.ts#projectHerdBlocks`.
   - `get_herd_status` builds `predationRiskBand` from the *count of historical events*: `>=3` → `'high'`, `>=1` → `'medium'`, else `'low'` (`src/farmbench/tools/registry/foundation.ts` lines ~723–729).
   - Probe P10 at day 177 (seed 1, peak risk): observation `'high'`, `manage_predation action=risk` `'high'` (2.5%), `get_herd_status` `'low'`. The two surfaces contradict each other on the exact field name.
   - **Fix:** replace the event-count block in `get_herd_status` with `predationRiskBand(predationRiskView(state, seed))[herdId].riskBand` (or a shared helper) so only one band authority exists; keep historical events as a separate `historicalEvents` field.

3. **`daysToPeak` goes negative after the peak.**
   - `predationRiskView` computes `daysToPeak: profile.peakDay - state.clock.day` with no wrap (`src/farmbench/engine/predation.ts`, line ~681). Probe P7 at day 300 reports `daysToPeak: -120` for feral dog (peak 180).
   - **Fix:** wrap to the next peak: `((peakDay - day) % 365 + 365) % 365` and label it "days to next peak".

4. **No seasonal pre-loss alert.** There is no observation alert when the band is medium/high or the peak approaches; `predationAlerts` only fires after bedding/pests decline or after a kill/injury (`src/farmbench/engine/predation.ts#predationAlerts`). The agent must poll `manage_predation action=risk` or read the observation field.
   - **Fix:** add a low/medium alert keyed on `riskBand !== 'low'` with `daysToPeak` and `enablingTool: 'manage_predation action=risk'`.

## Evidence

- `source-verified`: `observe-views.ts#projectHerdBlocks`, `foundation.ts` lines ~723–729, `predation.ts#predationRiskView`.
- `runtime-probed`: P1 (unregistered hides risk; risk returns `[]`), P10 (contradictory bands), P7 (negative `daysToPeak`), P9 (`get_livestock_guide` has no predation entry).
