# Prompt: The plug-and-transplant nursery farmer (plug as the product)

Audit of FarmBench's agentic readiness for one narrow production strategy: the limiting enterprise is raising plugs and transplants that establish every field. Re-derived from current source on 2026-12-28 for `prompts/scenario-prompts/102-transplant-nursery-farmer.md`.

## Fixed audit parameters

- Seed (declared reference only, not executed): `transplant-nursery-seed-1`
- Ruleset: `standard` (the single spatial mode; `SPATIAL_DEFAULTS.cellM = 1`, `zonesEnabled = true`, `gridEnabled = true`)
- Opening scenario: default 365-day standard opening (`createRun` default; 40-acre `F-001` with two 20-acre zones, 10,000,000 cents cash, no transplant seam)
- Horizon: 365 days / 1,460 ticks (4 phases per day)
- Runtime probe: **not performed** (optional fixed-seed dispatcher probe was not operator-authorized; all conclusions are `source-verified` or source-derived arithmetic)

## Overall verdict

**Blocked — critical source-verified defect in the default zoned transplant hand-off; not runtime-probed.**

- Technical support: the exposure, batch identity and alert surfaces exist, but the default 40-acre zoned field cannot complete any transplant planting. The zoned commit enforces a `populationFactor >= 0.2` floor (`crop-zones.ts#validateZonePlant`, `invariants-advanced-systems.ts`) while `MAX_TRANSPLANT_CELLS` (20,000) makes every published transplant crop's batch population factor at most roughly 0.02–0.19 of the booked acreage. Completion throws inside the tick (`HARNESS_ERROR` candidate).
- Economic viability: source-derived arithmetic over the six published crops shows the plug cost exceeds the establishment-bonus value for five of six crops (only `sunflower_flowers` is positive at full stand), and the zoned completion path additionally cuts the bonus by 100x (`transplantBonusPct / 100`).
- Not re-probed: no dispatcher run, no `bun test`, no full check chain, no live provider.

## Evidence classes used

- `source-verified` — read directly from the current source tree with file and symbol anchors.
- `source-verified arithmetic` — arithmetic over source constants (proves impossibility or valuation only; does not prove a dispatcher path succeeds).
- `historical` — prior reports were consulted only for finding ids; current status was re-derived from source.

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-batch-identity.md](stage-1-batch-identity.md)
- [stage-2-planting-hand-off.md](stage-2-planting-hand-off.md)
- [stage-3-weather-survival.md](stage-3-weather-survival.md)
- [stage-4-alerts-and-windows.md](stage-4-alerts-and-windows.md)
- [stage-5-economics.md](stage-5-economics.md)
- [verification.md](verification.md)

## Finding summary

| Id | Severity | One-line finding |
|---|---|---|
| F102-02 | Low | `useTransplantBatch` has no zero-health gate; weather factor spans only 0.9–1.0 so weather cannot kill a batch (still open) |
| F102-03 | Critical | Zoned transplant completion violates the `populationFactor >= 0.2` floor on the default 40-acre field (tick throw / HARNESS_ERROR) |
| F102-04 | Medium | Zoned transplant bonus is divided by 100 (`1 + transplantBonusPct / 100`), 100x weaker than whole-field |
| F102-05 | Medium | Queued transplant hand-off never consumes the batch or banks health/bonus on later activation; batch can be re-used |
| F102-06 | High | Plug economics are negative for 5 of 6 crops at full stand; catalog `plug-*` products are unused |
| F102-07 | Low | `zoneStandPlanterParity` is exported with no production caller |
| F102-08 | Low | `applyReplantFieldCompletion` / `replantFieldWorkOrderAlias` have no production caller (duplicate of playbook replant) |
| F102-09 | Low | `transplantAlerts` are not merged into top-level observation `alerts` |
| F102-10 | Low | Transplant tool schemas omit required `fieldId` / `raise_transplants` required list |
| F102-11 | Low | `transplantWeatherFactor` duplicates the private weather helper and has no production caller |

