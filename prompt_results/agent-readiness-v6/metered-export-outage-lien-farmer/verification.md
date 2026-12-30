# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.

## Run parameters

| Parameter | Value |
|---|---|
| Seed | `mex104-lien-2026` |
| Ruleset | `realism_v1` (`resolveRunConfig` is the only resolver) |
| Opening scenario | `buildStartingState` default (no power seam, no energy site) |
| Horizon | 365 days / 1,460 ticks |

No runtime probe was run: no `bun test`, no check chain, no live model provider, and no dispatcher probe (the prompt makes a fixed-seed dispatcher probe optional only with explicit operator authorisation). Every claim in this report is `source-verified` unless it cites a committed test file, which is labelled `committed-artifact` and used only as a lead.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | yes | yes | yes | 1 (entry) |
| `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` | yes | yes | no (module-local) | 2 |
| `src/farmbench/tools/registry/diversification.ts#settlePowerExportTool` | yes | yes | no (module-local) | 3 |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 40 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | yes | 5 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` | yes | yes | yes | 6 |
| `src/farmbench/engine/power-system.ts#generatorUsable` | yes | yes | yes | 5 |
| `src/farmbench/engine/power-system.ts#creditPowerExportMeter` | yes | yes | yes | 4 |
| `src/farmbench/engine/power-system.ts#settlePowerExport` | yes | yes | yes | 3 (callers include tool + year-end pass) |
| `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` | yes | yes | yes | 7 |

## Source files cited

- `src/farmbench/tools/registry/diversification.ts`
- `src/farmbench/tools/registry/finance-credit.ts`
- `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/diversified-enterprises.ts`
- `src/farmbench/engine/automation-assets.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/automation-profiles.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/emergency-response.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/profit-opportunities.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/settlement-guard.ts`

## `lat.md` references resolved

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/enterprise-economics.md#Final energy settlement guards` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/enterprise-economics.md#Diversified enterprises` | yes |
| `lat.md/events-markets.md#Events` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/machinery-labor.md#Automation and energy entities` | yes |
| `lat.md/land-water.md#Land, leases, and water#Farm utilities` | yes |

## Evidence class summary

| Class | Count / use |
|---|---|
| `source-verified` | All five stage traces, all gate outcomes, and all six findings |
| `committed-artifact` | `tests/unit/final-finance-energy.test.ts` (expects the `power_export` lien branch), `tests/unit/energy-fixes-export.test.ts`, `tests/unit/engine/enh-power-continuity.test.ts` — leads only |
| `runtime-probed` | None |
| `historical` | The 2026-12-28 01:54 report and prompt implementation notes — replaced by this pass |

## What was checked

- Registry: exactly one entry for `sell_power_export` (order 132.4) and `settle_power_export` (order 132.5); both admit all handler needs; no placeholder; `availableToolsForState` applies no gate.
- Dispatcher: `normalizeToolArgKeys` + `validateToolArgs` (permissive, closed exported schema) + `invokeTool` idempotency; `assertSourceDerivedArgs` echoes rejected price keys.
- Engine: `settlePowerExport` once key, `creditPowerExportMeter` grid gate, `settleEnergyContracts` lien gate and meter credit, `advancePowerNight` fuel burn, `reportGridOutage` cause normalisation, `lienSaleGuard` decision, NAV structure/receivable/obligation accounting, invariants.
- Night / scheduler: `runNightAutomations`, `settleEnergyAtYearEndNight`, `advancePowerNight`, `openIncident`/`respondToIncident`.
- Observation: `get_power_status`, `get_enterprise_status`, `get_nav_breakdown`, `get_lender_status`, `power:outage` alert, outage/fuel deadlines, incident alerts, `energyExport` sales slice.

## Notes

- Prior report files in this directory were overwritten from the current tree; `prior/` and `probes/` (absent) were not touched.
- No source, test, catalog, config or `lat.md/` file was modified.

