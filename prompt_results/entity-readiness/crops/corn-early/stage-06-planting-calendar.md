# Stage 6: Planting calendar — right, too early, too late

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Plant work orders, `get_field_status`, prevented-planting paths. |
| Exported schema | Crop id and planting day from clock. |
| Registration / availability | Work-order binding/queue live. |
| Handler / dispatcher | `timing-curves.ts#PLANTING_SLOPES:36` (no `corn_early` key), `TIMING_CROP_ALIASES:183-185` → `corn` (optimum day 121, 0.004/0.009), `plantingDateYieldFactor`, `soilTemperatureGate`, `FINAL_PLANTING_VOID_FACTOR:982`. |
| Engine mutation | `FINAL_PLANTING_DAYS` merges `RMA_CROP_PROFILES` (`:931-940`) with `corn_early` day 155 (`calibrated-finance.ts:148-160`); coverage and void factor apply. |
| Scheduler / Night caller | `finalPlantingCoverage` / `runTick`. |
| Persisted state / invariants | Stand/replant/coverage state persists. |
| Observation / alert | `get_field_status` publishes stage/stand and enabling tools. |
| Ledger / NAV settlement | Replant rebinds seed/labour/machine; insurance claims against day 155. |
| Exact source symbols | `timing-curves.ts#PLANTING_SLOPES#TIMING_CROP_ALIASES#FINAL_PLANTING_DAYS`; `calibrated-finance.ts#RMA_CROP_PROFILES.corn_early:148`. |

## Stage-specific reality

The Apr 10–May 25 window with Apr 15–May 5 optimum and final planting day 155 is applied, but the hybrid inherits the full-season corn slope (optimum day 121) through `TIMING_CROP_ALIASES`, so the published earlier optimum is not the one scored (CE-02). The prompt calls day 155 "explicitly non-RMA", yet a provisional RMA alias profile exists with prevented-planting factor 0.55 and coverage is available (CE-03). Replant still rebinds resources and produces a new stand.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Slopes inherited from corn | `timing-curves.ts:36,183-185` | source-verified | partial — CE-02 |
| Provisional RMA profile exists | `calibrated-finance.ts:148-160`; `timing-curves.ts:931-940` | source-verified | partial — CE-03 |
| Void factor and replant live | `FINAL_PLANTING_VOID_FACTOR:982`; `replantTriggered` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **CE-02 (Medium)** — Inherited corn planting slopes.
- **CE-03 (Medium)** — Provisional RMA profile contradicts "non-RMA".

## Stage verdict

The calendar is live but scored with corn slopes and a provisional RMA profile rather than the hybrid's published timing.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
