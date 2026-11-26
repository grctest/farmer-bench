# FarmBench entity audit — pumpkin (`pumpkin` / "Pumpkins")

Standalone source-first audit of one crop end to end. Scope guardrails from `plan-prompt/crops-09-pumpkin.md §5` are observed: livestock/bees/orchard/greenhouse/processing/family systems appear only where the pumpkin loop directly depends on them (pollination contract, hand labour, buyer, cool holding).

## Verdicts

| Axis | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, seed population, pollination effect, nutrient uptake, GDD phenology, planting deadline, contract fallback, frost harvest gate, grade-aware sale and NAV/invariants are live; produce holding/rot, produce harvest-moisture grading, pumpkin replant trigger, hand-pick labour and pumpkin-specific discovery/observability are not. |
| Economic viability | **Not verifiable** — no dispatcher probe was run (not authorized), no crop-specific fixed-seed 365-day settlement was executed. Source arithmetic only; no runtime success is claimed. |

## Persona / evidence frame

- Seed: `3` (published profitable reference seed; used only as a source-level reference constant).
- Ruleset: `standard`.
- Opening scenario: crop-only farm, warm well-drained field, pumpkin planted in its catalog window with purchased seed/fertilizer/lime and an optional pollination contract.
- Horizon: 365 days / 1460 ticks, four phases per day.
- Evidence classes used: **source-verified** (current `src/` reads), **committed-artifact** (dated published figures, not proof of today's source), **historical** (prior audit IDs only), **runtime-probed** (none — dispatcher probes not authorized).

## Documents

| File | Stage / purpose |
|---|---|
| [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Identity, catalog, discovery |
| [stage-02-site-and-soil.md](stage-02-site-and-soil.md) | Site and soil best/worst ground |
| [stage-03-nutrition.md](stage-03-nutrition.md) | Nutrition good/bad |
| [stage-04-weather-and-climate.md](stage-04-weather-and-climate.md) | Weather and climate |
| [stage-05-management-practices.md](stage-05-management-practices.md) | Management practices best/worst |
| [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Planting calendar right/early/late |
| [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md) | Growth and monitoring |
| [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Harvest timing |
| [stage-09-harvest-execution-and-grading.md](stage-09-harvest-execution-and-grading.md) | Harvest execution and quality grading |
| [stage-10-sale-economics-by-grade.md](stage-10-sale-economics-by-grade.md) | Sale economics by grade |
| [stage-11-storage-and-spoilage-to-price.md](stage-11-storage-and-spoilage-to-price.md) | Storage, rot, spoilage-to-price |
| [stage-12-unsellable-and-failed-output.md](stage-12-unsellable-and-failed-output.md) | Unsellable and failed output |
| [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Profit, invariants, repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | What was read, what was verified, and what was not run |

## Finding counts

Critical 1 · High 2 · Medium 5 · Low 3 (11 total). See `findings-and-fixes.md`.
