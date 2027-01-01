# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. **No runtime
probe, dispatcher call, test run or provider call was executed.**

Evidence classes: `source-verified` for everything below; **no `runtime-probed` claims**.

## Audit context (repeated for evidence discipline)

- **Seed:** none (static audit; proposed `--seed 1` for any authorised probe)
- **Ruleset:** `realism_v1` (single realism mode, `resolveRunConfig`)
- **Livestock detail:** `individual` (`resolveLivestockDetail`)
- **Opening scenario:** `standard` (`CANONICAL_OPENING_ID`)
- **Horizon:** 365 days / 4 phases a day

## Prompt source anchors (58 checked, 0 missing)

All 58 `src/...ts#symbol` anchors named in the prompt resolve in the current tree and are exported:

| File | Symbols checked |
|---|---|
| `src/farmbench/tools/registry.ts` | `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas` |
| `src/farmbench/tools/input-schema-fallbacks.ts` | `TOOL_ARG_KEYS_BY_NAME` |
| `src/farmbench/tools/registry-types.ts` | `normalizeToolArgKeys` |
| `src/farmbench/runner/tool-validation.ts` | `validateToolArgs` |
| `src/farmbench/runner/dispatcher.ts` | `invokeTool` |
| `src/farmbench/tools/livestock/livestock.ts` | `livestockToolEntries` |
| `src/farmbench/tools/livestock/registry-livestock.ts` | `manageLivestock` |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts` | `buyLivestock`, `sellLivestockProduct`, `speciesForLivestockProduct` |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` | `manageLivestockHusbandry` |
| `src/farmbench/tools/livestock/registry-livestock-followups.ts` | `manageLivestockFollowups` |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts` | `manageLivestockDepth` |
| `src/farmbench/engine/livestock-ration.ts` | `SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `assessBunkSpace` |
| `src/farmbench/engine/livestock-growth.ts` | `SPECIES_GROWTH_CURVES`, `weightAtAgeKg` |
| `src/farmbench/engine/calibrated-livestock.ts` | `feedForGainKg` |
| `src/farmbench/engine/livestock-reserves.ts` | `reserveQualityReport` |
| `src/farmbench/engine/livestock-breeding.ts` | `BREEDING_WINDOWS`, `thiConceptionPenalty`, `gestationLossProbability` |
| `src/farmbench/engine/livestock-nutrition.ts` | `giveColostrum` |
| `src/farmbench/engine/livestock-health.ts` | `recordTreatment`, `checkLivestockSaleAllowed` |
| `src/farmbench/engine/livestock-disease.ts` | `advanceHerdDisease` |
| `src/farmbench/engine/routine-husbandry.ts` | `applyRoutineProcedure` |
| `src/farmbench/engine/herd-work.ts` | `runWeighSession` |
| `src/farmbench/engine/livestock-welfare.ts` | `welfareBand`, `WELFARE_MINIMUM_STANDARD` |
| `src/farmbench/engine/housing.ts` | `checkHousingCapacity` |
| `src/farmbench/engine/housing-grazing.ts` | `overstockingConditionPenalty` |
| `src/farmbench/engine/livestock-husbandry.ts` | `disposalCompoundCharge`, `arrivalStandstill`, `DISPOSAL_COMPOUND_DEADLINE_DAYS` |
| `src/farmbench/engine/livestock-sale-gate.ts` | `livestockSaleGate` |
| `src/farmbench/engine/livestock-movements.ts` | `issueMovementCertificate` |
| `src/farmbench/tools/registry/markets.ts` | `marketsToolEntries` |
| `src/farmbench/engine/livestock-processing.ts` | `processorDeliverySlots`, `processorDeliveryAcceptance` |
| `src/farmbench/engine/value-added-processing.ts` | `PROCESSING_LINES`, `processValueAddedBatch`, `advanceProcessingNight` |
| `src/farmbench/engine/storage-logistics.ts` | `consumeInventoryQuantity` |
| `src/farmbench/engine/market-sale-paths.ts` | `settledLotPriceCents` |
| `src/farmbench/engine/animal-enterprises.ts` | `livestockProductLotAmounts` |
| `src/farmbench/engine/labor-system.ts` | `createLaborSystem` |
| `src/farmbench/engine/finance-system.ts` | `createFinanceSystem` |
| `src/farmbench/engine/observe.ts` | `buildObservation` |
| `src/farmbench/engine/scoring.ts` | `scoreFarmRun`, `computeDetailedNav` |
| `src/farmbench/engine/state/invariants.ts` | `assertStateInvariants` |
| `src/farmbench/engine/state/invariants-livestock.ts` | `assertLivestock` |

Re-run result: `checked 58 missing 0`.

## Live-caller checks (new in this pass)

| Symbol | Callers found (non-test) | Verdict |
|---|---|---|
| `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` | only its re-export in `livestock.ts`; no engine/tool caller | **zero-caller** (F-06, still-open F13-01) |
| `src/farmbench/engine/calibrated-livestock.ts#livestockRoleForHerd` | none in `src/` (tests only) | zero-caller (F-03) |
| `src/farmbench/engine/calibrated-livestock.ts#resolveLivestockRoleForHerd` | none in `src/` | zero-caller (F-03) |
| `src/farmbench/engine/calibrated-livestock.ts#housingCapForLivestockRole` | none in `src/` | zero-caller (F-03) |
| `src/farmbench/engine/calibrated-livestock.ts#baseLivestockSpeciesId` | only `housingCapForLivestockRole` | not live (F-03) |
| `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` | `advanceDisposalCompounding`, `disposalCompoundingPreview` | live (Night) |
| `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` | `livestockSaleGate`, `livestock-movements`, `observe-alerts`, `livestock-cohorts` | live |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | `registry-livestock.ts`, `registry-livestock-sales.ts`, `registry-livestock-depth.ts`, `registry/markets.ts`, `registry/animal-care.ts` | live across all outlets |
| `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` | `livestock-welfare.ts`, `livestock-processing.ts`, `livestock-health.ts`, `registry-livestock-depth.ts`, `observe-views.ts` | live |
| `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` | `gestationLossProbability` (used by Night `advanceHerdGestation`) | live |
| `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability` | `advanceHerdGestation` (Night) | live |
| `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` | `labor-system.ts` (Night) | live |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | `livestock-tick.ts` (Night) | live |
| `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` | `livestock-tick.ts` | live; for swine `daily_product_units_per_head = 0` |

## Cited source files (prompt + this audit)

All prompt-cited source files are present: `src/farmbench/engine/{animal-enterprises,
calibrated-livestock,finance-system,herd-work,housing-grazing,housing,labor-system,
livestock-breeding,livestock-disease,livestock-growth,livestock-health,livestock-husbandry,
livestock-movements,livestock-nutrition,livestock-processing,livestock-ration,livestock-reserves,
livestock-sale-gate,livestock-welfare,market-sale-paths,observe,routine-husbandry,scoring,
storage-logistics,value-added-processing}.ts`; `src/farmbench/runner/{dispatcher,tool-validation}.ts`;
`src/farmbench/tools/{input-schema-fallbacks,registry-types}.ts`;
`src/farmbench/tools/livestock/{livestock,registry-livestock,registry-livestock-sales,
registry-livestock-husbandry,registry-livestock-followups,registry-livestock-depth}.ts`;
`src/farmbench/tools/registry/markets.ts`; `src/farmbench/engine/state/invariants.ts`,
`src/farmbench/engine/state/invariants-livestock.ts`.

Additional files read for this audit: `src/farmbench/engine/livestock-tick.ts`,
`src/farmbench/engine/livestock-tick-helpers.ts`, `src/farmbench/engine/housing.ts`,
`src/farmbench/engine/predation.ts`, `src/farmbench/engine/market-rhythm.ts`,
`src/farmbench/tools/registry/{market-rhythm,housing,foundation,animal-care,predation,herd-work,
value-added-processing,observe}.ts`, `src/farmbench/engine/state/opening-scenarios.ts`,
`src/farmbench/engine/run-config.ts`, `src/farmbench/engine/scenario.ts`,
`src/farmbench/tools/livestock/livestock.ts`.

## lat.md references

All 19 referenced documents exist: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
`livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `crop-operations.md`,
`environmental-systems.md`, `events-markets.md`, `marketing-channels.md`,
`enterprise-economics.md`, `finance.md`, `finance-night.md`, `scoring.md`, `state-model.md`,
`state-seams.md`, `invariants.md`, `lat.md`, `provenance-integrity.md`. Root `README.md` and
`CHANGELOG.md` were also read.

## Provider schema read (static)

`exportToolSchemas()` was executed (pure registration read, not a dispatcher probe) to capture the
exact provider-facing key sets used in the stage matrices, e.g.:

- `manage_livestock`: 178 keys (incl. `action`, `herd_id`, `components`, `inventoryLotId`,
  `quantityKg`, `bunkCmPerHead`, `moldRisk`, `product`, `unit`, `head`, `head_count`; no `action`
  enum).
- `buy_livestock`: 10 keys (`species`, `head`, `housing`, `housingId`, `facilityId`, `lactating`,
  `lactationDay`, `daysBred`, `speciesId`, `dry_run`).
- `send_to_processing`: 96 keys (incl. `head`/`head_count`, `herd_id`, `species`, `pickup_day`,
  `pickupYearIndex`).
- `get_herd_status`: 5 keys (`herd_id`, `detail`, `cursor`, `limit`, `dry_run`).
- `get_processor_queue`: 8 keys (`days`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`,
  `zone_id`, `dry_run`).
- `manage_markets`: 54 keys with `action`/`verb` and `crop`, `species`, `herd_id`, `weightKg`,
  `lot_id`.

## Summary

- Anchors checked: 58; missing: 0.
- Prompt-cited symbols: all present and exported.
- New zero-caller symbols: `feedForGainKg` (known F13-01) and `livestockRoleForHerd`/its wrapper
  chain (F-03).
- Evidence classes present in this pass: `source-verified` (all), source-derived arithmetic
  (Stage 7), `historical` (prior report content explicitly not carried forward).
- Runtime probes: **none** (no operator authorization).


---

# Implementation verification (2026-12-31)

Evidence classes: **source-verified** for code changes, **runtime-probed** for the targeted
`bun test` cases below. The remediation closes F-01..F-09.

## Commands run and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-swine-pork-farmer.test.ts` | 18 pass, 0 fail |
| `timeout 180 bun test tests/unit/agent-readiness-v6-swine-pork-farmer.test.ts tests/unit/entity-readiness/animals-swine-consequences.test.ts` | 35 pass, 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/animals-swine.test.ts` | 61 pass, 1 fail (pre-existing `SW-02` sow-vs-finisher FCR ratio) |
| `timeout 180 bunx biome check <all touched src + test files>` | no errors; only pre-existing warnings |
| `timeout 180 lat check` | 301 pre-existing repo-wide errors; none at the edited `lat.md/livestock-systems.md` line |

## Findings verified

| Finding | Verified by |
|---|---|
| F-01 | `collect` returns `NO_RAW_MEAT_ON_HAND` with `enablingTool: process_livestock`; no lot duplication after `process_livestock` |
| F-02 | `swineCarcassGradeForHerd`, `process_livestock`, `send_to_processing`, `runWeighSession`, `herdStatus`, weight advice and `effectiveHerdWeightKg` all read `resolvedHerdWeightKg`; unweighed aged swine grade/payout match; 130 kg herd grades A at both outlets |
| F-03 | `live role callers` confirmed; sow purchase clamps `sowHead <= 8`, species stays `swine`; plain finisher has no sow role |
| F-04 | fresh herd `get_herd_status` bunk is `BUNK_OK`; `manage_markets action=weight` returns the curve weight |
| F-05 | `manage_livestock action=sell headCount:5` sells 5 head; `manage_markets` sell recommendation includes `head` |
| F-06 | `batch_status` reports `expectedFeedToMarketKg` via `feedForGainKg` and calibrated FCR 3.0 |
| F-07 | Successful treat debits `costCents × treatedHead` once; under-funded treat returns `INSUFFICIENT_FUNDS` without recording |
| F-08 | Manual `parturition` stamps `lastFarrowing*`; breed 2 days later returns `REBREEDING_TOO_SOON` with `minIntervalDays:160`; allowed after 161 days |
| F-09 | `MANAGE_LIVESTOCK_ACTIONS` advertises routine procedures; every husbandry handler action is in `ALL_MANAGE_LIVESTOCK_ACTIONS` |

## Pre-existing failures observed (out of scope)

- `tests/unit/entity-readiness/animals-swine.test.ts`
  `swine implementation — SW-02 ... sow FCR while a finisher stays at 3.0` — ratio assertion
  fails in the current tree independently of F-01..F-09.
- `tests/unit/engine/livestock-breeding-health.test.ts` (23 pass, 3 fail): stale vet-script
  caller test and welfare-adjusted cull-quote expectations.
- `tests/unit/engine/agent-readiness-v2-crossfile.test.ts` SP-4 pork curing and
  `tests/unit/tools/w1b-livestock-tool-fixes.test.ts` `rationId` schema — out-of-scope
  in-flight failures.

## Intentional behavior changes

- Raw-meat `collect` is an actionable `NO_RAW_MEAT_ON_HAND` rejection instead of
  `INSUFFICIENT_INVENTORY`.
- Unweighed herds with a recorded age resolve on the species growth curve; only herds with
  neither weight nor age are refused by the weigh gate.
- Treatments now require cash and post a `veterinary`/`cash` ledger entry.
- Explicit `parturition` now stamps the same farrowing clock as the Night path.
- `cohortStatus` (exposed via `manage_livestock action=batch_status`/`cohort`) now includes
  `expectedFeedToMarketKg`.
