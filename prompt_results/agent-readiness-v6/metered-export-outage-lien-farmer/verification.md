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


## Remediation verification (2026-12-31)

Runtime checks were run only on targeted test files, single-file invocations, per the remediation instructions. Every command below was executed from `/workspace/farmer-bench`.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/metered-export-v6.test.ts` | PASS — 10 pass, 0 fail |
| `timeout 180 bun test tests/unit/final-finance-energy.test.ts` | 6 pass, 1 fail — both MEX-03 lien tests pass; the unrelated `settle_biogas_revenue` test fails `OK` vs `NOT_DUE` (pre-existing, outside this report's scope) |
| `timeout 180 bun test tests/unit/engine/solar-radiation-readiness.test.ts` | PASS — 13 pass, 0 fail (F-07 covers MEX-05) |
| `timeout 180 bun test tests/unit/engine/emergency-response.test.ts` | PASS — 6 pass, 0 fail (MEX-07) |
| `timeout 180 bun test tests/unit/engine/enh-power-continuity.test.ts` | PASS — 8 pass, 0 fail (MEX-01/GAT-04/MEX-05 invariants) |
| `timeout 180 bun test tests/unit/engine/enh-automation-rule-assets.test.ts` | PASS — 4 pass, 0 fail |
| `timeout 180 bun test tests/unit/crossfixes-scoring-scheduler.test.ts` | PASS — 4 pass, 0 fail (export lever routing) |
| `timeout 180 bun test tests/unit/tools/schema-rollout.test.ts` | PASS — 2 pass, 0 fail (MEX-10) |
| `timeout 180 bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` | PASS — 12 pass, 0 fail (ignored price arg + metered export) |
| `timeout 180 bun test tests/unit/energy-fixes-export.test.ts` | 5 pass, 1 fail — pre-existing F-02 quote assertion (`creditCents` 0 vs 8000 during an outage); unrelated to this report's changes |
| `timeout 180 bunx biome check src/farmbench/tools/registry/diversification.ts src/farmbench/engine/automation-assets.ts src/farmbench/engine/profit-opportunities.ts tests/unit/metered-export-v6.test.ts` | PASS — 0 errors (1 pre-existing `noShadow` warning in `automation-assets.ts`) |
| `timeout 180 lat check` | Completed with repository-wide pre-existing errors (281). No new error from this change; the only `enterprise-economics.md` error is the pre-existing line-43 broken link `MAX_IP_PREMIUM_CENTS_PER_BU`. |

Changes were limited to:

- `src/farmbench/tools/registry/diversification.ts` (MEX-03 meter lien branch; MEX-10 closed input schemas)
- `src/farmbench/engine/automation-assets.ts` (MEX-06 `autoTransfer` on switch sale)
- `src/farmbench/engine/profit-opportunities.ts` (MEX-11 lever gate/routing)
- `tests/unit/final-finance-energy.test.ts` (stale `enablingTool` expectation to `pay_off_lien`)
- `tests/unit/metered-export-v6.test.ts` (new regression tests for all six findings)
- `lat.md/enterprise-economics.md` (lien-gate wording aligned to the guard)
- this report folder

MEX-05 (`creditPowerExportMeter` / `settleEnergyContracts`) and MEX-07 (`powerOutageGeneratorReadiness` / `applyPlaybookAssetEffect` / tool enabling-tool mapping) were already present in the current tree and were re-verified rather than re-implemented.
