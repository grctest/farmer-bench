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

**Fully enforced (audit closed on 2027-01-01).**

All ten findings recorded in this folder are now implemented in source and
verified: per-zone weather and per-zone trafficability exist, per-zone cut
metrics are surfaced in observation and status reads, the repeat-cut parity and
skip contract is enforced by an invariant, a zone that loses readiness at commit
no longer completes silently, the `flower_cutter` specialty binds flower harvest
orders, the dead zone helpers are gone, `cutCount` counts scoped zoned cuts, and
`zoneSoils` advances with the daily water/nutrient flux. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-01).

- Technical support: the repeat-cut, bunch-unit, unique-lot-ID, cooler-gated core
  loop for zoned flower fields is wired end to end in source (zone creation →
  per-zone plant → per-zone GDD to `flowering` → per-zone harvest work order →
  per-zone cut counter → bunch lot per zone per cut → per-zone ledger labour →
  zone NAV/observation alerts), and the five open gaps from the 2026-12-29 pass
  are closed. Per-zone weather (`zoneWeatherForZone`), per-zone trafficability
  (`ZoneState.trafficable`), per-zone observation/status readouts
  (`zoneFlowerCutReadout`), the cross-zone parity invariant and the pre-commit
  readiness guard are verified by tests.
- Economic result: **not re-probed.** Source establishes the settlement plumbing
  but no fixed-seed 365-day run was executed; this is an environment/scope limit,
  not an open defect.

### Original 2026-12-29 verdict (retained for audit trail)

**Partially functional.**

- Technical support: ... Two advertised capabilities are incomplete:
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
| FFZ-03 | High | Implemented and verified: bounded per-zone weather (`zoneWeatherForZone`) and per-zone `trafficable` gate |
| FFZ-04 | High | Implemented and verified: per-zone `flowerCutting` readout (cut count, expected cuts, bunch yield, latest grade, enabling tool) in observation, `get_field_status`, `get_zone_detail` |
| FFZ-05 | Medium | Implemented and verified: cross-zone cut-parity invariant + persisted `flowerCutSkip` records; contract documented in `lat.md/flowers.md` |
| FFZ-06 | Medium | Implemented and verified: pre-commit `zoneHarvestCommitBlock` + `ZONE_NOT_MATURE` notice leaves the order retryable |
| FFZ-07 | Medium | Implemented and verified: `requiredSpecialtyForOperation` binds `flower_cutter` to flower harvest orders |
| FFZ-08 | Low | Implemented and verified: dead `microclimateForField`, `appendZonedHistory`, `mergeZonedHistoryToField` removed; remaining helpers have live callers |
| FFZ-09 | Low | Implemented and verified: scoped `field:zone` cut postings make `flowerEnterpriseBudget.cutCount` count every zoned cut |
| FFZ-10 | Low | Implemented and verified: `advanceZoneSoilWater` advances each zone's water/temperature; per-zone nutrient uptake already daily |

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
- The 2026-12-29 static audit pass modified no files. The 2027-01-01
  implementation pass that closed the findings edited `src/farmbench/engine/`
  (`weather.ts`, `crop-zones.ts`, `agronomy.ts`, `zone-fanout.ts`,
  `field-zones.ts`, `observe.ts`, `state/realism-contracts.ts`,
  `state/invariants-advanced-systems.ts`), `tools/registry-work-order-harvest.ts`,
  `tools/registry/observability.ts`, `lat.md/` and tests; see
  `findings-and-fixes.md#implementation-status-2027-01-01`.
