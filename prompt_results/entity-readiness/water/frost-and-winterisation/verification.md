# Verification and limits — frost protection, winterisation and burst pipe

## What was checked (source-first)

- **Design docs** (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`) read first: `land-water.md`, `catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` (plus the remaining root-level lat.md docs).
- **Engine**: `water-rights.ts` (constants, hazard helpers, feasibility, source math, caller-input resolvers, irrigation completion, guard predicate, budget view), `water-operations.ts` (frost arming/night resolution, harvest gate wrapper, burst spill, alerts), `catalog/water.ts` + `catalog/data/water/water.json`, `agronomy-field-weather.ts`, `agronomy.ts`, `agronomy-charges.ts`, `crop-completion.ts`, `crop-kill-gates.ts`, `variable-irrigation.ts`, `sensor-irrigation.ts`, `tile-drainage.ts`, `soil.ts`, `tick.ts`, `ledger.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `scoring.ts`, `state/invariants*.ts`, `community.ts`, `weather.ts`, `events.ts`, `calibrated-weather.ts`, `labor-system.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.
- **Tools**: `tools/registry.ts`, `tools/registry/water.ts`, `tools/registry/water-operations.ts`, `tools/registry/infrastructure.ts`, `tools/registry/field-work.ts`, `tools/registry/field-work-irrigation-gates.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/observability.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`, `tools/input-schema-fallbacks.ts` + generated `.json`.
- **Symbol/caller greps**: every named helper in the prompt (`frostPlantingGate`, `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome`, `applyBurstToField`, `clearBurstFromField`, `pipeBurstIrrigationGate`, `frostGuardActiveOn`, `frostHarvestGateForField`, `MAX_FROST_ARMS_PER_NIGHT`, `fieldWaterBudgetView`, `walkPivotInspection`, `sensorIrrigationAdvice`, `setVariableIrrigation`, `tileDrainageForSoilWater`, `fieldWaterSetbackCheck`, `waterStressFactor`, `lodgingLossFactor`, `advanceWaterOpsNight`), all water/irrigation/burst tool registrations (duplicate check), and burst/winterisation alert strings.
- **No repository file outside this output folder was written.** No source, test, catalog, configuration or lat.md document was modified.

## What was not run

- No `bun test`, no test harness, no check chain, no CI, no typecheck, no live model provider.
- No fixed-seed dispatcher probe (no operator authorization). **Runtime behavior was not re-probed.** All stage claims are static file/symbol evidence (`source-verified`), not observed behavior.
- No committed artifact was used to prove current behavior. The prior report in this folder was read as a historical lead only.

## Persona (recorded, not executed)

Seed `1` · default ruleset · `standard` opening scenario · 365-day horizon (4 phases/day). No probe run.

## Evidence-class ledger

| Class | Used |
|---|---|
| source-verified | All 12 stage traces, constants, gate predicates, call sites, duplicate-registration check, and findings FW-01/05/06/07 + WF-01. |
| committed-artifact | None. |
| runtime-probed | None. |
| historical | Prompt "Current implementation notes" and prior report files (IDs FW-01/05/06, WF-01, WF-08, RESOLVED-2/4) — re-derived from current source, not trusted. |

## Confidence

- **High** on FW-01, FW-05, FW-06, FW-07 and WF-01: each is a direct read of a definition plus its call sites (or a documented absence of one) in the current tree.
- **High** on the hazard math and wiring: constants, gating predicates, ledger postings and Night callers are explicit in source.
- **Medium** on the "no proactive burst alert" claim: it rests on greps over `observe-alerts.ts`/`observe.ts`/`water-operations.ts`; an alert could theoretically be projected from another module, but the named helpers and their callers were searched repo-wide.
- **Low / not verifiable** on economics and on any claim that a dispatcher path succeeds; no runtime probe was performed.
