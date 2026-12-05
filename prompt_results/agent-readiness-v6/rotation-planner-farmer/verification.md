# Verification — rotation planner (89)

## Constraints honoured

No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
Tools: `read`, `glob`, `grep`, `lat_locate`, `write` only. **Runtime not
re-probed** — no dispatcher/agronomy run executed; claims labelled
source-verified (SV), source-derived arithmetic, committed-artifact, historical.
Writes only under `prompt_results/agent-readiness-v6/rotation-planner-farmer/`.

## Documents read

Prompt 89 (full, §§1–6 + footer); root `README.md`, `CHANGELOG.md`;
`lat.md/` direct-Markdown glob enumeration (59 files, tests/cache excluded),
focus reads: `land-water.md` (Crop history and rotation, Parcels and
ownership in full), `crops.md`, `crop-operations.md`, `spatial-realism.md`,
`spatial-internals.md`, `scheduler.md`, `finance.md`, `finance-night.md`,
`scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`,
`tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` (implementation-map leads). `lat locate`
tried on three sample queries, returned no sections; direct reads substituted.
Not read: `plans/`, `deferred/`, prior audits (source-first per §1).

## Symbol / caller checks (grep-verified)

Registry: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`,
`availableToolsForState` (`registry.ts:584,745,771,837`). Planning:
`recordCropPlan`/`cropPlanBudget`/`latestCropPlan` (`crop-plan.ts:161,292,373`;
handler `field-work.ts:1682` — no `amend` forwarded, read directly),
`recordFarmPlan`/`farmPlanVariance` (`farm-plan.ts:94,172`; handler forwards
`amend`, `farm-plan.ts:46`). History: `withFieldHistory`,
`yearsSinceHistoryCrop`, `rotationAcceptance`, `rotationDiversityIndex`,
`rotationDiversityAdvisory` (zero src callers), `plantingRotationQuality`,
`withPlantingHistoryQuality`, `initialQuality` (definitions only),
`zonedRotationPenaltyFactor` (live caller `agronomy.ts:1988`),
`rotationPenaltyForZone` (definition only), `plantZone`/`harvestZone`
(`crop-zones.ts:453,974`; harvest yield formula read at `:1059-1069`).
Quality/yield: `refinedRotationQualityFactor` (`crop-quality.ts:640`;
callers `agronomy.ts:1984`, `spatial/grid-tick.ts:670`),
`ROTATION_INTERVAL_YEARS` (`crop-quality.ts:1643`),
`continuousCornYieldFactor`/`continuousCornFactorForHistory`/`harvestedYield`
(`yield.ts:62,75,341`; sole settlement caller
`crop-completion-harvest.ts:597-602` — whole-field fixed, zone dropped).
Planting gate: `rotationAcceptance` strict branch in
`registry-work-order-planting.ts:1289-1312`; `strictPolicyFromInput`
(`registry-work-orders.ts:125`). Observation: `get_field_status` history/
pressure rows (`observability.ts:455,637,1048`). Durability:
`assertFarmPlanState`, `assertTillageState` (`invariants-extra.ts:1784,1934`,
hub `invariants.ts:141,152`).

## Arithmetic (source-derived)

Intervals: potato/sugar_beet/dry_bean/alfalfa 3yr; canola/sunflower/pumpkin
2yr; corn/soy/wheat/barley/oats/sorghum 1yr. Ceiling: yr2 −5%, yr3 −10%,
yr4+ −15%. Acceptance penalty floor 0.7. History bound 4 seasons ≥ max
interval 3 — no interval is unrememberable within the bound.

## Provenance & limits

No executed evidence; seed 1/single-ruleset/default-opening/365-day appear
only in proposed regressions. Reference seeds 1–3 losses are
committed-artifact (`README.md:3`) about the scripted driver, not this persona.
Source-only limits: schema-admission of the `rotationPolicy` opt-in key and
runtime agronomy ordering were not probed; defects/impossibilities only.
Fixes are proposals for the operator's normal check chain (not run here).
