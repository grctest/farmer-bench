# Prompt: The heavy-rain crusting farmer

Audit report for `prompts/environmental-prompts/01-heavy-rain-crusting-farmer.md`, re-derived on 2026-12-28 against the current tree with fixed-seed runtime probes.

## Verdict

**Agent-ready for the crusting/replant loop on the default (zoned) field surface.**

The crusting curve, replant trigger and replant work-order path are now wired into the zoned stand path as well as the legacy whole-field stand. `cropWeatherStressForStand` is shared by the whole-field agronomy branch and each zone in `qualityForZone`; zone stands persist `crustLossPct`, `crustEventLossPct`, `crustEventPeakMm`, `crustEventDay`, `emergedPlantsPerAcre`, `targetPlantsPerAcre` and `replantRecommended`, `get_replant_advice` aggregates zone stands and reads live 48 h rain, and `plant_field(replant:true)` replaces a crust-thinned active zone. `crustRisk` now forecasts the 25 mm / 48 h band on `get_field_status` and `plant_field`, and harvest explanations/summaries attribute crusting.

- Evidence class: **runtime-probed** (seed 1, public dispatcher, 2026-12-28) + **source-verified** + **implemented & verified** (2026-12-30).
- 2026-12-30 implementation: all CRITICAL/HIGH/MEDIUM findings and L1/L2 implemented at root cause; see `findings-and-fixes.md` "Implementation status".
- Fixed-seed zoned crusting checks on 2026-12-30: one 27.1 mm event applies 20.63% emergence loss once (no double-apply on day 56), cumulative `crustLossPct` is derived from emerged/target, and a zoned `get_replant_advice` returns `zones[]` with `replantRecommended: true`.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors cited by prompt | 6/6 resolve; all exported and called |
| Files cited by prompt | 9/9 resolve |
| lat.md references | 6/6 resolve |
| Runtime probes run (seed 1) | 4 fixed-seed dispatcher probes |
| Default zoned field crust loss applied | **Yes** (zone `cropWeatherStressForStand` wired; 2026-12-30 checked) |
| Legacy whole-field crust loss applied | Yes (20.63% then 20.96%; emerged 28,160 → 17,665.9 on the pre-fix tree) |
| Replant trigger reached | Whole-field and zoned (via zone stand telemetry) |
| Replant work order accepted | Yes (`plant_field` with `replant:true`) once feat/soil gates pass, on whole-field and crust-thinned zones |
| Documented tool args rejected by schema | Fixed (`include_zones`, `get_replant_advice` crop/zoneId/rainMmLast48h, `get_climate` fieldId) |
| Existing crust unit tests | `w5-crop-environment-wiring` pass (6/6) |

## Report contents

- [verification.md](verification.md) — anchor, file and lat.md verification plus the runtime probe log
- [01-orientation.md](01-orientation.md) — field status, climate and forecast reads
- [02-planting-window.md](02-planting-window.md) — soil-temperature gate, seedbed factors and planting work orders
- [03-heavy-rain-crusting.md](03-heavy-rain-crusting.md) — heavy-rain emergence loss and trafficability
- [04-population-assessment.md](04-population-assessment.md) — emerged population vs target and replant trigger
- [05-replant-execution.md](05-replant-execution.md) — replant work order, second seed/labor cost and fresh stand
- [06-stand-recovery-yield.md](06-stand-recovery-yield.md) — population/quality to harvested yield reconciliation
- [07-profit.md](07-profit.md) — fixed-seed year profit and the published lens counterfactual
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol-level fixes

## Method and evidence classes

- `runtime-probed` — executed through `createRun` + `createSession` + `invokeTool` on the public dispatcher surface with `seed: '1'` on 2026-12-28. No live model provider was invoked.
- `source-verified` — read current `src/` and `lat.md/` files and traced each symbol and caller.
- `unit-tested` — ran the existing focused tests in `tests/unit/...` with `bun test`.
- `derived` — conclusion from verified source plus probe data.
- `not-verified` — could not be exercised through the public surface.

Fixed-seed probe scenarios (all seed 1):

1. **Zoned default (shipped realism):** ordered seed, slept to day 47, unlaid/configured planter, attempted planting days 47–51, advanced days 51–60. Result: planted zones exist, `field.cropStand` stays undefined, no crust loss, `get_replant_advice` returns all nulls.
2. **Legacy whole-field control (in-memory zones removed, to prove the calibration is wired):** same timeline; crust loss at day 55, replant recommendation at day 56, advice and alerts at day 58–62.
3. **Replant execution (legacy whole-field):** `plant_field(replant:true)` from day 58; cold-seedbed and smoke refusals, refuel dependency, successful replacement on day 60–61.
4. **Read-only tool-surface probes:** `get_field_status`, `get_weather_forecast`, `get_climate`, `get_replant_advice` at day 1 and with optional arguments.

