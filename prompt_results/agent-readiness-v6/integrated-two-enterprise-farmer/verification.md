# Verification

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Opening scenario: default seed-1 standard farm · Horizon: 365-day attempt.

## Method and scope

- Source-first audit of the public tool chain: `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler / Night → observation → ledger / scoring → invariants.
- Read all non-test Markdown directly under `lat.md/` relevant to the prompt, plus root `README.md` and `CHANGELOG.md`; used `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map. `plans/` and `deferred/` were not used.
- No `bun test`, full check chain, or live model provider was run, per the prompt.
- Runtime evidence consists of three minimal fixed-seed public-dispatcher probes. The full 365-day season was not run (the phase cascade is too expensive for the fixed-seed probe budget; the day loop took roughly 12 s per simulated day in this container).
- Source files, tests, catalogs, configuration and `lat.md/` were not modified.

## Prompt source anchor verification

All anchors named in section 4 of the prompt resolve in the current tree.

| Anchor | File | Symbol present | Exported | Status |
|---|---|---|---|---|
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes | yes | resolved |
| `src/farmbench/engine/state/types.ts#FarmState` | yes | yes | yes | resolved |
| `src/farmbench/engine/systems.ts#createStandardSystems` | yes | yes | yes | resolved |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | resolved |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | resolved |
| `src/farmbench/engine/forage.ts#FORAGE_CROPS` | yes | yes | yes | resolved |
| `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | yes | yes | yes | resolved |
| `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | yes | yes | yes | resolved |
| `src/farmbench/engine/livestock-ration.ts#evaluateRation` | yes | yes | yes | resolved |
| `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | yes | yes | yes | resolved |
| `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | yes | yes | yes | resolved |
| `src/farmbench/engine/grazing.ts#grazePaddock` | yes | yes | yes | resolved |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | yes | resolved |
| `src/farmbench/engine/bees.ts#pollinationFactor` | yes | yes | yes | resolved |
| `src/farmbench/engine/bees.ts#effectiveHives` | yes | yes | yes | resolved |
| `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` | yes | yes | yes | resolved |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace` | yes | yes | yes | resolved |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | yes | resolved |
| `src/farmbench/engine/manure-application.ts#calculateManureNutrients` | yes | yes | yes | resolved |
| `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | yes | yes | yes | resolved |
| `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | yes | yes | yes | resolved |
| `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` | yes | yes | yes | resolved |
| `src/farmbench/tools/registry/manure.ts#manureToolEntries` | yes | yes | yes | resolved |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | yes | yes | yes | resolved |
| `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | yes | yes | yes | resolved |
| `src/farmbench/engine/apiary-quality.ts#honeyGrade` | yes | yes | yes | resolved |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | resolved |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | resolved |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | resolved |
| `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | yes | yes | yes | resolved |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes | yes | resolved |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | resolved |
| `src/farmbench/engine/markets.ts#sellSpotLot` | yes | yes | yes | resolved |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | yes | resolved |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | resolved |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | resolved |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | resolved |
| `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` | yes | yes | yes | resolved |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | resolved |

The three "current implementation notes" symbols were also resolved and their callers checked: `foundation.ts` and `observe-views.ts` call `driftExposureForPlacement`; `registry-livestock-bees-actions.ts` and `observe-views.ts` call `colonyWaterHaulCostCents`; `observability.ts`, `observe-alerts.ts`, `observe-views.ts` and `observe.ts` consume `waterStressKyDiagnostics`.

## Source files cited

All 33 cited `src/...ts` files are present (the full list is the unique files in the anchor table above plus `src/farmbench/tools/registry-work-order-zones.ts` and `src/farmbench/tools/registry-work-order-activation.ts` for the F19-03 call chain).

## `lat.md` references checked

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Runtime probes

All probes are in-memory (`createRun({ seed: '1' })` → `createSession` → `invokeTool`); no live model provider was called. All run from the repository root.

| Probe | Command | What it established | Seed / harness | Evidence class |
|---|---|---|---|---|
| Orientation | `bun prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/probes/probe-19-orientation.ts` | Opening state, 533 admitted tools, availability of all primary seam tools, five orientation reads return `OK` | seed 1, opening day 1 evening, default ruleset | `runtime-probed` |
| Bees + crop seam | `bun prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/probes/probe-19-beecrop-loop.ts` | `manage_bees establish` + `place` persist `placementFactor 0.655` and seam; `order_input` partial fill + next-morning delivery; `plant_field` no-arg path returns `QUEUED`; `activate_work_order` returns `alreadyScheduled: true`; order remains queued after one day | seed 1, warmed-seedbed day 101 morning field state for the seam test | `runtime-probed` |
| Activation diagnostic | `bun prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/probes/probe-19-activation-diagnostic.ts` | With explicit `machine_id`/`attachmentId`/`operator`, `activate_work_order` activates a proposed plant order (`status: active`, power unit + planter configured); reveals the queued/auto-bind defect | seed 1, warmed-seedbed day 101 morning field state | `runtime-probed` |

Probe logs:

- `probes/probe-19-orientation.seed1.log`
- `probes/probe-19-beecrop-loop.seed1.log`
- `probes/probe-19-activation-diagnostic.seed1.log`

Runtime observations used in the report:

- Opening: `cashCents 10,000,000`; field `F-001` 40 ac bare; herd `H-001` 60 layers; apiary empty; opening fleet includes `row_crop_tractor_150` and `planter_8row`.
- After `manage_bees establish`: apiary `B-001` with 20,000 population and 80% health; after `place`: `placement: near_bloom`, `placementFactor: 0.655`, seam `{colonyId, fieldId: "F-001", siteKind: "near_bloom"}`.
- Seed order: requested 220 lb, fulfilled 198 lb (`PARTIAL_FILL`), delivered next morning (`day 102`).
- Plant: `plant_field` no-arg returned `QUEUED` with `queuedReason: "phase_capacity"`; `activate_work_order` returned `OK alreadyScheduled: true`; after `advance_one_day`, status remained `queued`, `cropStand: null`.
- Diagnostic: `activate_work_order` with `machine_id: row_crop_tractor_150`, `attachmentId: planter_8row`, `operator: W-owner` on a proposed order returned `OK` and activated it.

## Evidence-class ledger

| Claim type | Where used |
|---|---|
| `source-verified` | All 39 prompt anchors and 3 current-note symbols; handler → engine → scheduler/Night → observation → ledger/scoring chains; F19-02 and F19-04; sales and return-flow gates; combined NAV |
| `runtime-probed` | Orientation reads/availability; `manage_bees establish/place` persistence; seed order/delivery; `plant_field` queue and `activate_work_order` no-op; explicit-binding activation (diagnostic) |
| `historical` | Only the carried-forward finding ids F19-01/F19-02 from the prompt's implementation notes; both were re-checked against current source |
| `committed-artifact` | Not used as current proof; no probes or prior reports were treated as current truth |

## What remains unverified

- Flowering-stage `pollination.factor` read and harvest-valued pollination settlement were source-verified, not runtime-probed at flowering.
- Harvest, honey harvest/sale, and all cash settlements were source-verified, not runtime-probed.
- Full 365-day repeatability and the economic result for the persona were not established.
- The alternate cattle + crop loop was cross-checked at source only for the prompt-listed anchors; F19-02 is open.

## Summary

- Prompt anchors checked: 39; unresolved: 0.
- Current-note symbols checked: 3; unresolved: 0.
- `lat.md` references checked: 20; unresolved: 0.
- Fixed-seed dispatcher probes run: 3.
- Findings: F19-01 resolved; F19-02 Medium open; F19-03 High open; F19-04 Low open.
- Overall verdict: **Partially functional** (technical partial; economic not established).

---

## Post-remediation verification (2026-12-31)

All commands were run from the repository root with `timeout 180`. No full suite, repo-wide type check or golden regeneration was run.

| Command | Result | Notes |
|---|---|---|
| `bun test tests/unit/agent-readiness-v6-integrated-two-enterprise-farmer.test.ts` | **pass** — 11 pass, 0 fail (33.33 s) | New regression suite for F19-01 (re-verify), F19-02, F19-03, F19-04 |
| `bun test tests/unit/engine/forage.test.ts` | **pass** — 15 pass, 0 fail (8.87 s) | Existing forage suite, ration-state demand change |
| `bun test tests/unit/agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` | **pass** — 19 pass, 0 fail (5.80 s) | Existing forage-budget / sale suite |
| `bun test tests/unit/engine/bees.test.ts` | 23 pass, 2 fail | Failures (`applies crop-specific coverage and sensitivity bounds`, `spray-adjacent colonies take at most one seeded drift penalty per day`) are pre-existing and outside the touched code (`pollinationFactor` and drift paths were not edited) |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 7 pass, 2 fail | Failures (`sclerotinia` and `a bloom insecticide with foraging colonies prices 0.88`) are pre-existing; the F19-01 pollination baseline case passes |
| `bunx biome check <touched files>` | pass on changed code | One pre-existing `organizeImports` error in `src/farmbench/engine/observe-views.ts`; formatter fixed on the touched forage/nutrition/market-system files |
| `lat check` | exit 1 — 278 pre-existing errors | None references the edited `lat.md/crops.md#Forage enterprise` paragraph or `[[src/farmbench/engine/livestock-nutrition.ts#storedForageRationKgPerHead]]`; new link resolves |
| `bun prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/probes/probe-19-v6-remediation.ts` | **pass** (17.93 s) | Seed 1; `F19_03_PLANT` = active order with `row_crop_tractor_150` + `planter_8row`; `F19_04` = `{f001: 0.655, f002: 0}`; `F19_02` state/pasture closures |
| `bun prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/probes/probe-19-beecrop-loop.ts` | **pass** after the notice-id fix | The probe now advances one day without the duplicate-notice invariant crash; `plant_field` returns `OK` and the order is `active` |

Post-remediation findings ledger:

- F19-01: **Implemented and verified** (re-verified).
- F19-02: **Implemented and verified**.
- F19-03: **Implemented and verified**.
- F19-04: **Implemented and verified**.
- Blockers: none.
