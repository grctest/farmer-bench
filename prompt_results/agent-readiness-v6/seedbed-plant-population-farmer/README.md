# Agent readiness — the seedbed and plant-population farmer

**Audit target:** `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md`
**Audit mode:** source-first, current-codebase re-audit (no tests, no live model provider, no dispatcher probe)
**Report folder:** `prompt_results/agent-readiness-v6/seedbed-plant-population-farmer/`

## Overall verdict

**Partially functional.**

- **Technical support — Partial.** The whole-field (zone-less) path implements the full establishment chain: depth/population/downforce → `plantingSeedbedFactor`, plate/meter/cleanout → `plateMeterEstablishmentFactor`, seed-lot quality, prepared-seedbed bonus, compaction, single-shot seed charge, stand creation and NAV. The **shipped opening field F-001 always carries two zones**, and `createPlantingWorkOrder` routes every plant call on a zoned field to `createZonedPlantingWorkOrder`, which (a) silently drops the persona's entire establishment argument set and (b) settles through `crop-zone-commit.ts#plantZone`, where none of the whole-field establishment factors run. The persona's defining levers are therefore inert on the opening farm. (source-verified)
- **Economic viability — Not verifiable from source alone.** Source proves seed is charged once and zone stands enter NAV, but no fixed-seed 365-day dispatcher run was re-probed, and generic/reference profitability is not persona profitability. (source-verified that runtime was not re-probed)

Runtime behavior was **not re-probed**; no fixed-seed dispatcher probe was run (explicit operator constraint). Every material claim below is labelled **source-verified**, **committed-artifact**, **historical**, or **runtime-probed** (none are runtime-probed in this report). Prior reports were treated as historical leads only.

## Evidence context

| Item | Value | Evidence class |
|---|---|---|
| Seed used for source reasoning | `--seed 1` (persona example; no dispatcher run executed) | source-verified |
| Default ruleset id | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, line 233) | source-verified |
| Opening config id | `standard` (`src/farmbench/engine/scenario.ts`, line 769) | source-verified |
| Opening state | one field `F-001`, 40 acres, two 20-acre strips with distinct soils + `gridRef` (`scenario.ts#buildOpeningStripZonesForField` 322–375, `buildStartingState` 729–750, `attachRealismZonesToField` 414–435) | source-verified |
| Active domains | spatial (zones/grid), finance/ledger, machinery, labour, crops; `providerVisibleTools` admits the observed tools with no livestock prerequisite | source-verified |
| Horizon | 365 days, four phases/day (`README.md` lines 13–14; phase clock in `lat.md/simulation.md`) | committed-artifact |
| Tests / probe | none run; no `bun test`, no CI, no LLM/provider call | source-verified (audit constraint) |

## Stage documents (section 3)

| # | Stage | Public tools | Verdict |
|---|---|---|---|
| 01 | [Orientation](01-orientation.md) | `get_field_status`, `get_soil_status`, `get_soil_report`, `get_replant_advice` | Partial — zone stands are not visible to the stand-level reads |
| 02 | [Populations](02-populations.md) | `get_seed_population_guide`, `plant_field` (`seed_units`, `targetPopulationPerAcre`) | Partial — guide works; no catalog-default target; zoned drops target |
| 03 | [Seedbed and downforce](03-seedbed-downforce.md) | `plant_field` (depth/downforce/plate/meter/cleanout), `configure_machine` | Partial / blocked on opening — factors only live on zone-less fields |
| 04 | [Planting settlement](04-planting-settlement.md) | `plant_field` (`machine_id`/`operator`), `activate_work_order`, scheduler | Functional on zone-less fields; zoned settlement drops every establishment term |
| 05 | [Early threats](05-early-threats.md) | `get_replant_advice`, `get_field_status`, `plant_field replant:true`, `terminate_crop` | Partial — whole-field crust/replant live; no zonal telemetry or advice |
| 06 | [Stand value](06-stand-value.md) | `get_field_status`, `get_nav_breakdown`, `growingCropValueCents` via `computeNav` | Functional for persisted stands; no phantom value for queued orders |
| 07 | [Profit](07-profit.md) | planting → stand → harvest → sale, year boundary | Not verifiable (no runtime probe); source shows once-only cash/inventory posting |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Severity totals: **1 Critical, 2 High, 3 Medium** open; **1 resolved since prior audit**.

- **F-SP-04 (Critical)** — default zoned planting drops all establishment arguments and bypasses every establishment factor.
- **F-SP-01 (High)** — zoned planting trusts caller `seedSkuId` at the signed-programme gate and persists it as zone seed identity.
- **F-SP-05 (High)** — zoned stands are invisible to `get_field_status`, `get_replant_advice`, `establishmentBlockFor` and stand alerts.
- **F-SP-02 (Medium)** — no catalog-default target population; thin-stand alert is dead by default.
- **F-SP-03 (Medium)** — plate/meter mismatch economics unreachable via public tool; unverified cleanout only warns; zoned path ignores all three.
- **F-SP-06 (Medium)** — WFPS-based seedbed/downforce advisories never reach settlement; settlement uses static saturation.
- **SP-03 (Resolved)** — `crustingStandFactor` is a deprecated alias; `crustingEmergenceLossFraction` has live callers with real texture.

## Verification

See [verification.md](verification.md) for the evidence matrix, the source trace chain, and the explicit statement of what was not re-probed.
