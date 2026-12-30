# domestic well — FarmBench individual-entity audit

Static, source-first audit of the single water source `domestic_well` (well, 150 LPM, 25 ML/yr, 92% reliability, 1.8 kWh/ML at 12¢/kWh) for `prompts/plan-prompt/water-01-domestic-well.md`. Re-derived from current `src/` on 2026-12-29.

## Fixed run context

- Seed: `domestic-well-audit-01`
- Ruleset: `standard`
- Opening scenario: canonical opening, `F-001` on `home_place_40` (40 ac, `home_yard`)
- Horizon: 365 days, four-phase clock

## Verdict

**Partially functional** — source-verified.

- **Technical support:** **partially functional**. The end-to-end loop exists and is consequential: catalog identity → `buy_water_right` → `WR-/WELL-<fieldId>` right and well → feasibility gates → drought cut → volume/energy/stage weighting → soil water → live yield stress → frost/winterisation/burst → drainage → observation → ledger/NAV. Four defects break advertised gates: a free implicit `home_yard` well bypasses the entity (DW-01), the annual allocation reset is defeated by a labour water round (DW-03), `home_yard` setbacks can never breach (DW-04), and several feasibility refusals lack an actionable next tool (DW-05).
- **Economic result:** **not probed**. Source-derived: purchasing the 40-acre right costs 117,500¢/yr and adds 40,000¢ of `waterRights` NAV; energy is ~33.2¢/ML at 65% pump efficiency; the same 25 ML/yr entitlement is currently obtainable for free on `home_yard`. No profitability claim is made from a single seed.

## Evidence classes used

- `source-verified` — every claim in this report.
- No `runtime-probed`, `committed-artifact` or `historical` claim establishes current status. No dispatcher probe, `bun test`, check chain or model provider was run.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md)
- [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md)
- [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md)
- [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Findings at a glance

| ID | Severity | Title |
|---|---|---|
| DW-01 | High | Free implicit `home_yard` well bypasses `domestic_well` and mints NAV |
| DW-02 | Medium | Well-capacity downgrade allowed by default |
| DW-03 | High | Labour `water_round` steals the annual allocation reset stamp |
| DW-04 | Medium | `home_yard` setback distances can never breach the settlement gate |
| DW-05 | Medium | Feasibility refusals lack an actionable next tool |
| DW-06 | Low | Engine drought curve resolves by source type, mis-curves reclaimed |
| DW-07 | Low | Observation `remainingMl` ignores curtailment |
| DW-08 | Low | Stage weight multiplies delivered soil depth |
| DW-09 | Low | Doc drift: `applyWinteriseCompletion` live callers |

## Method

Read the design docs first (`lat.md/*.md`, `README.md`, `CHANGELOG.md`), then traced `TOOL_REGISTRY` → `availableToolsForState` → argument normalization → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, grepping all callers of every named helper. No source, test, catalog, config or `lat.md/` file was modified; only files in this report directory were overwritten.
