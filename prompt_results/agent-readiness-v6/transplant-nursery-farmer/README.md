# Prompt: The plug-and-transplant nursery farmer (plug as the product)

Audit of FarmBench's agentic readiness for one narrow production strategy: the limiting enterprise is raising plugs and transplants that establish every field. Re-derived from current source on 2026-12-28 for `prompts/scenario-prompts/102-transplant-nursery-farmer.md`.

## Fixed audit parameters

- Seed (declared reference only, not executed): `transplant-nursery-seed-1`
- Ruleset: `standard` (the single spatial mode; `SPATIAL_DEFAULTS.cellM = 1`, `zonesEnabled = true`, `gridEnabled = true`)
- Opening scenario: default 365-day standard opening (`createRun` default; 40-acre `F-001` with two 20-acre zones, 10,000,000 cents cash, no transplant seam)
- Horizon: 365 days / 1,460 ticks (4 phases per day)
- Runtime probe: **not performed** (optional fixed-seed dispatcher probe was not operator-authorized; all conclusions are `source-verified` or source-derived arithmetic)

## Overall verdict

**Implemented and verified (post-remediation, 2026-12-31).** Every open finding in scope (F102-02 through F102-11) is implemented at the root cause and covered by regression tests; every stage is complete.

- Technical support: the default 40-acre zoned field now completes transplant planting. `validateZonePlant` and the zone invariant accept a `transplantScaled` stand below the 0.2 seed floor, `applyZoneDECommit` passes the flag, and a 20,000-cell `dry_bean` batch on the two-zone `F-001` commits with `populationFactor < 0.2` and clean state invariants.
- Health / weather survival: `useTransplantBatch` rejects a zero-health batch (`TRANSPLANT_UNHEALTHY`) and a lethal-night hand-off (`TRANSPLANT_WEATHER_KILLED`), `advanceTransplantNight` freezes a batch on a lethal night (`TRANSPLANT_LETHAL_NIGHT_MIN_C`), and the dead-batch alert names `raise_transplants`.
- Economics: per-cell costs are reconciled with the catalog (`plug-*` SKUs now exist for all six crops and match the engine) and every published crop's full-stand plug cost is below saved-seed cost plus the net establishment bonus.
- Zoned bonus: `effectiveSeedQuality = min(1, seedQuality * (1 + transplantBonusPct))` (the `/100` scaling is gone).
- Queued hand-off and obsolescence: queued orders consume their batch once and stamp the chill/bonus factors before activation; `transplantAlerts` now feed the top-level `observation.alerts`; schemas declare required fields and aliases; `zoneStandPlanterParity` and the unified replant authority are live.
- Runtime probing: all evidence is `source-verified` plus targeted `bun test` runs (no fixed-seed dispatcher probe was run).

## Evidence classes used

- `source-verified` — read directly from the current source tree with file and symbol anchors.
- `source-verified arithmetic` — arithmetic over source constants (proves impossibility or valuation only; does not prove a dispatcher path succeeds).
- `runtime-probed` — targeted regression test execution (`bun test` on the specific new/touched test files).
- `historical` — prior reports were consulted only for finding ids; current status was re-derived from source.

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-batch-identity.md](stage-1-batch-identity.md)
- [stage-2-planting-hand-off.md](stage-2-planting-hand-off.md)
- [stage-3-weather-survival.md](stage-3-weather-survival.md)
- [stage-4-alerts-and-windows.md](stage-4-alerts-and-windows.md)
- [stage-5-economics.md](stage-5-economics.md)
- [verification.md](verification.md)

## Finding summary (post-remediation)

| Id | Severity | One-line finding | Status |
|---|---|---|---|
| F102-02 | Low | Zero-health batch gate and weather survival kill path | Implemented and verified |
| F102-03 | Critical | Zoned transplant completion on the default 40-acre field | Implemented and verified |
| F102-04 | Medium | Zoned transplant establishment bonus scaling | Implemented and verified |
| F102-05 | Medium | Queued transplant hand-off consumes the batch once | Implemented and verified |
| F102-06 | High | Plug economics and catalog `plug-*` SKU parity | Implemented and verified |
| F102-07 | Low | `zoneStandPlanterParity` wired into the live zone path | Implemented and verified |
| F102-08 | Low | Single replant authority handling `replantRecommended` | Implemented and verified |
| F102-09 | Low | `transplantAlerts` merged into top-level observation `alerts` | Implemented and verified |
| F102-10 | Low | Transplant tool schemas require their core fields | Implemented and verified |
| F102-11 | Low | Single weather-factor authority and preview parity | Implemented and verified |

See `findings-and-fixes.md` → "Implementation status" for changed symbols and test evidence.

## Pre-remediation snapshot (original audit, 2026-12-28)

The following verdict and finding table are preserved from the original audit before remediation.

**Original verdict:** Blocked — critical source-verified defect in the default zoned transplant hand-off; not runtime-probed.

| Id | Severity | One-line finding |
|---|---|---|
| F102-02 | Low | `useTransplantBatch` has no zero-health gate; weather factor spans only 0.9–1.0 so weather cannot kill a batch |
| F102-03 | Critical | Zoned transplant completion violates the `populationFactor >= 0.2` floor on the default 40-acre field |
| F102-04 | Medium | Zoned transplant bonus is divided by 100 (`1 + transplantBonusPct / 100`), 100x weaker than whole-field |
| F102-05 | Medium | Queued transplant hand-off never consumed the batch or banked health/bonus on later activation |
| F102-06 | High | Plug economics negative for 5 of 6 crops; catalog `plug-*` products unused |
| F102-07 | Low | `zoneStandPlanterParity` exported with no production caller |
| F102-08 | Low | `applyReplantFieldCompletion` / `replantFieldWorkOrderAlias` had no production caller |
| F102-09 | Low | `transplantAlerts` not merged into top-level observation `alerts` |
| F102-10 | Low | Transplant tool schemas omitted required `fieldId` / `raise_transplants` required list |
| F102-11 | Low | `transplantWeatherFactor` duplicated the private weather helper

