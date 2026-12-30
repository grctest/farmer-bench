# Flower field zones — FarmBench individual-entity audit

Static, source-first audit of the `flower_field_zones` entity (`cut_flowers` and
`sunflower_flowers` on 1–6 management zones). Re-derived from the current tree on
**2026-12-29** for `prompts/plan-prompt/land-09-flower-field-zones.md`.

Fixed context recorded for this pass: source-only (no runtime probe authorised),
no seed/ruleset/opening/horizon was executed. Evidence classes used:
`source-verified` (current code) and `historical` (prior report IDs, not treated
as proof of current behaviour). No `runtime-probed` or `committed-artifact`
claims are made.

## Overall verdict

**Partially functional.**

- Technical support: the repeat-cut, bunch-unit, unique-lot-ID, cooler-gated core
  loop for zoned flower fields is wired end to end in source (zone creation →
  per-zone plant → per-zone GDD to `flowering` → per-zone harvest work order →
  per-zone cut counter → bunch lot per zone per cut → per-zone ledger labour →
  zone NAV/observation alerts). Two advertised capabilities are incomplete:
  per-zone weather/trafficability does not exist (all zones share one field
  reading) and per-zone flower state is not surfaced in the observation/status
  tools beyond a briefing alert. There is no cross-zone cut-parity rule.
- Economic result: **not re-probed.** Source cannot establish 365-day zone
  profitability; no fixed-seed dispatcher run was executed.

## Findings summary

| Id | Severity | Status |
|---|---|---|
| FFZ-01 | — | Resolved: zoned flower cut calls `flowerCoolingGate` |
| FFZ-02 | — | Resolved: `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` carry flower entries matching the catalog |
| FFZ-03 | High | Open: no per-zone weather or per-zone trafficability |
| FFZ-04 | High | Open: per-zone cut counter / grade / bunch yield missing from observation and status reads |
| FFZ-05 | Medium | Open: no cross-zone repeat-cut parity rule or documented parity contract |
| FFZ-06 | Medium | Open: a zone harvest that becomes unready at commit is silently completed with no notice |
| FFZ-07 | Medium | Open: `flower_cutter` worker specialty is not bound to flower harvest work orders |
| FFZ-08 | Low | Open: dead/duplicate zone helpers (`microclimateForField`, `zoneStandPlanterParity`, `rotationPenaltyForZone`, `appendZonedHistory`, `mergeZonedHistoryToField`) |
| FFZ-09 | Low | Open: `flowerEnterpriseBudget.cutCount` undercounts zoned fields |
| FFZ-10 | Low | Open: `zoneSoils` is not advanced by the daily water/nutrient flux |

Full detail, exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [stage-1-identity-and-zone-creation.md](stage-1-identity-and-zone-creation.md)
- [stage-2-per-zone-planting.md](stage-2-per-zone-planting.md)
- [stage-3-gdd-maturity-cut-parity.md](stage-3-gdd-maturity-cut-parity.md)
- [stage-4-zone-weather-soil.md](stage-4-zone-weather-soil.md)
- [stage-5-zone-cut-work-orders.md](stage-5-zone-cut-work-orders.md)
- [stage-6-bunch-units-no-bushel.md](stage-6-bunch-units-no-bushel.md)
- [stage-7-quality-unique-lot-ids.md](stage-7-quality-unique-lot-ids.md)
- [stage-8-heterogeneous-rollup.md](stage-8-heterogeneous-rollup.md)
- [stage-9-rotation-memory.md](stage-9-rotation-memory.md)
- [stage-10-failure-modes.md](stage-10-failure-modes.md)
- [stage-11-profit-invariants.md](stage-11-profit-invariants.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Every claim is traced from the public tool registry through dispatcher
  validation, handler, engine mutation, scheduler/Night caller, persisted state,
  invariant, observation, ledger/NAV settlement and named source symbol.
- `lat.md/`, root `README.md` and `CHANGELOG.md` were read first for intent;
  `plans/` and `deferred/` were not used to establish current status.
- No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified.
