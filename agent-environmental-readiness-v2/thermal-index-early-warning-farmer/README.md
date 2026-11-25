# Thermal-index-early-warning farmer — agentic readiness audit (v2)

## Verdict

**Partially ready.** The three named helpers are no longer dead code: `heatStressIndex`, `coldStressIndex` and `stressIsDangerous` are called by the Night tick (cold), by `buildObservation` herd views and by `get_herd_status`, with thresholds reachable on seed 1 (37 THI-danger days, 57 wind-chill-danger days by probe). The core remaining gap is **heat-warning alignment** — the tick's live heat damage uses a raw `tMaxC >= 32` band, so 34 of 37 THI danger days predict no loss — plus no dedicated early-warning alert and no thermal driver/profit proof.

## Lens and scope

A fixed-seed (`--seed 1`) 365-day season through public tools: compute THI and wind-chill from daily weather, watch danger thresholds before heat/cold losses land, and act on warnings. Ration design, breeding and marketing are out of scope. No live model provider invoked. Design intent: `lat.md/livestock-systems.md`, `lat.md/weather.md#Daily weather`, `lat.md/information-programs.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md#Observations`, `lat.md/scoring.md`, root `README.md`.

## Stage documents

| Stage | File | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Daily weather and indices are observable per herd; thresholds published. |
| 2. Heat index | [stage-2-heat-index.md](stage-2-heat-index.md) | THI computed and delivered, but not consumed by the tick's heat loss. |
| 3. Cold index | [stage-3-cold-index.md](stage-3-cold-index.md) | Wind-chill drives a real added nightly health/mortality penalty. |
| 4. Danger flags | [stage-4-danger-flags.md](stage-4-danger-flags.md) | Both flags reachable; heat flag diverges from actual loss on 34/37 days. |
| 5. Delivery | [stage-5-delivery.md](stage-5-delivery.md) | Indices reach `buildObservation` and tools; no dedicated warning alert. |
| 6. Response | [stage-6-response.md](stage-6-response.md) | `action=shelter` mutates state and cuts load, but no warning triggers it. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Thermal loss is small and silent in NAV; no thermal driver. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes. |

## Key source symbols

- `src/farmbench/engine/livestock-depth.ts`: `HEAT_DANGER_THI` (:243), `COLD_DANGER_WINDCHILL_C` (:245), `heatStressIndex` (:255), `coldStressIndex` (:267), `stressIsDangerous` (:277).
- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (:157-224) — cold wind-chill caller.
- `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (:791-817) — live heat/cold bands.
- `src/farmbench/engine/observe-views.ts:1350-1362`, `src/farmbench/engine/observe.ts:214-218, 1283` — observation delivery.
- `src/farmbench/tools/registry/foundation.ts:376-388` — tool delivery.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts:792-848` — shelter response.

## What works

All three helpers are wired and reachable; cold warnings cause real added penalties with shelter relief; indices and thresholds appear in the agent's observation and tool reads.

## What is broken

Heat THI warnings do not predict the tick's heat loss (34/37 false positives on seed 1); no dedicated thermal alert with `enablingTool`; notice codes unmapped; no thermal driver and no NAV consequence for thermal loss.
