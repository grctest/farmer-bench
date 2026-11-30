# Stage 2 — Threshold

**Verdict: The shared grain gate and lower oilseed gate both exist and are authoritative; only the readout bypasses the oilseed branch.**

## Design intent

`lat.md/enterprise-economics.md#Chains and sale paths` and `lat.md/crops.md#Yield and harvest` describe moisture/shrink pricing from stored lot state; the lens requires oilseed to self-heat sooner than grain.

## What works

- [source-verified] `SILO_HEATING_GRAIN_THRESHOLDS` = moisture > 20%, temperature > 20 °C, holding > 24 h (`storage-logistics.ts:583-587`); `SILO_HEATING_OILSEED_THRESHOLDS` = 15% / 15 °C / 12 h (`:596-600`).
- [source-verified] `siloHeatingRisk` (`storage-logistics.ts:603-626`) selects the gate from the `oilseed` boolean; `siloHeatingRiskLots` (`:633-658`) derives that boolean from `handlingClass === 'oilseed'` and returns at-risk lot ids.
- [runtime-probed] Grain at 22/25/48 → `true`; oilseed at 16/16/13 → `true` (the latter would be `false` under the grain gate).

## What is broken or missing for the agent

- [source-verified] `SILO_HEATING_EVENT_PROPOSAL.rollRule` repeats the constants rather than reading them at roll time (`storage-logistics.ts:686-694`); it is documentation of intent, not an executable predicate (S-02).
- [source-verified] The readout's missing oilseed argument means the agent's threshold view is the grain one for every lot (S-01).

## How to fix

- Make the proposal's gate a function that calls `siloHeatingRiskLots` with the live inventory, and have the readout pass the same oilseed flag (S-01/S-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: siloHeatingRisk (:905) applies shared grain and lower oilseed thresholds from state.
