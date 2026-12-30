# Verification

Re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree. Evidence class: `source-verified` for all source claims. No runtime dispatcher probe was run; no `bun test`, full check chain, or live model provider was invoked.

## Prompt configuration recorded

- Seed: `farmbench-pe-audit-2026-12-29`
- Ruleset: `realism_v1` (`RulesetId`)
- Opening scenario: `standard` (`CANONICAL_OPENING_ID`; `lat.md/state-model.md#Opening scenarios`)
- Horizon: 365 days / 1,460 ticks, yearIndex 0 → 1

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live callers / occurrence | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/engine/power-system.ts#POWER_EXPORT_CENTS_PER_KWH` | yes | yes | yes | 2 (`power-system.ts`) | source-verified |
| `src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/power-system.ts#creditPowerExportMeter` | yes | yes | yes | 2 files (`diversified-enterprises.ts:1268`, `power-system.ts:696`) | source-verified |
| `src/farmbench/engine/power-system.ts#powerExportQuoteCents` | yes | yes | yes | 5 files (tools, scoring, observation, engine) | source-verified |
| `src/farmbench/engine/power-system.ts#settlePowerExport` | yes | yes | yes | 3 files (`systems.ts:188`, `diversification.ts:152`, tests) | source-verified |
| `src/farmbench/engine/power-system.ts#reportGridOutage` | yes | yes | yes | 3 files (`operations.ts:1013`, `events.ts:1149/1255`, `power-system.ts:562`) | source-verified |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | 12 files (automation, observation, tools, scoring) | source-verified |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes | 2 files (`automation.ts:897` + declaration) | source-verified |
| `src/farmbench/engine/power-system.ts#stormOutageDays` | yes | yes | yes | 2 files (`reportStormGridOutage`, `events.ts`) | source-verified |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE` | yes | yes | yes | 11 | source-verified |
| `src/farmbench/engine/diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE` | yes | yes | yes | multiple | source-verified |
| `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` | yes | yes | yes | 3 (`systems.ts`, `diversification.ts`, tests) | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | hundreds | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 | source-verified |

## Source files cited

| File | Present | Key symbols traced |
|---|---|---|
| `src/farmbench/engine/power-system.ts` | yes | constants, meter, quote, settlement, outage |
| `src/farmbench/engine/diversified-enterprises.ts` | yes | `ENERGY_TECHNOLOGIES`, share/floor, `settleEnergyContracts` |
| `src/farmbench/engine/systems.ts` | yes | `settleEnergyAtYearEndNight` folded into the finance slot |
| `src/farmbench/engine/scoring.ts` | yes | `exportReceivableCents`, `powerContinuityCents` |
| `src/farmbench/engine/state/invariants-extra.ts` | yes | `assertLeverageState`, `assertDiversifiedState`, `assertPowerAvailabilityParity` |
| `src/farmbench/tools/registry/diversification.ts` | yes | `settle_energy_contracts`, `sell_power_export`, `settle_power_export`, `get_enterprise_status` |
| `src/farmbench/tools/registry/operations.ts` | yes | `get_power_status`, `report_grid_outage` |
| `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts` | yes | observation and alerts |
| `src/farmbench/engine/profit-opportunities.ts` | yes | export lever |
| `src/farmbench/runner/tool-validation.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` | yes | boundary validation and generated schema |

## Read-only schema introspection (not a behaviour probe)

A read-only script (`/tmp/inspect_pe.ts`, importing `registry.ts` and `tool-validation.ts`, no state mutation, no dispatcher call) confirmed:

- `sell_power_export` and `settle_power_export`: `domain: 'markets'`, `phase: 'M/A/E'`, no `available` predicate, no `prerequisite`.
- Exported provider schema for `sell_power_export` properties: `action, exportKwh, fromDay, priceCentsPerBu, price_basis, quantity, quantityL, quantity_bu, quantity_kg, tariffCentsPerKwh, verb, dry_run` — **`priceCents` is absent** (F-PE-07).
- `validateToolArgs` accepts `{}`, `{priceCents}`, `{exportKwh}`, `{tariffCentsPerKwh}` and the combination with `ok: true`, `unsupportedArgs: []`.
- `TOOL_ARG_KEYS_BY_NAME` (fallback JSON) records `sell_power_export: ['action','exportKwh','priceCents','tariffCentsPerKwh']`.

This is schema introspection only; it is **not** a runtime-probed claim.

## lat.md references used

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/simulation.md` | yes |

## Verification gates

| Gate | Result |
|---|---|
| All prompt-cited symbols resolve | yes (0 missing) |
| All prompt-cited files exist | yes (0 missing) |
| Every named helper has a live caller | yes (`creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`, `reportGridOutage`, `powerAvailable`, `advancePowerNight`, `stormOutageDays`, `settleEnergyContracts`, `lienSaleGuard`) |
| Single registry entry per tool, no duplicate | yes (`TOOL_BY_NAME` throws on duplicate; the three entries are distinct) |
| Tool codes registered | yes (`NO_POWER_EXPORT`, `ALREADY_SETTLED`, `GRID_DOWN`, `SALE_REQUIRES_LIEN_RELEASE`, `NOTHING_TO_SETTLE`, `PRECONDITION_FAILED`) |
| Once-key ledger protection | yes (`postLedgerEntry` returns the ledger unchanged on an existing once key) |
| Invariants cover meter state | yes (`assertLeverageState`, `assertDiversifiedState`, `assertPowerAvailabilityParity`) |
| NAV includes the export receivable (grid up) | yes (`scoring.ts:908-910`); **no** while grid is down (F-PE-03) |
| `availabilityFactor` bucket neutral when opt-in off | yes (`bounded(undefined,0,1,1) = 1` → 0) |
| Runtime / fixed-seed 365-day probe | **not performed** |

## Summary

- Anchors checked: 18; missing: 0.
- Zero-caller anchors: 0.
- Open findings: 3 Medium (F-PE-03, F-PE-04, F-PE-05), 6 Low (F-PE-06..F-PE-11); prior F-PE-01/F-PE-02 verified resolved.
- Runtime behaviour claims: none.

