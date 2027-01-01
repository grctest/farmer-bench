# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Audit header

- **Seed:** `--seed 1` recorded; not executed.
- **Ruleset:** `realism_v1`.
- **Opening scenario/state:** canonical 40-acre Home place lease, two 20-acre zones, $100,000 starting cash, standard opening fleet, opening layer flock, no apiary, no protected structure, no flower cooler.
- **Horizon:** 365 crop days (four phases per day).
- **Runtime probe:** none. This file does not claim dispatcher success. Source-derived arithmetic is labelled as such.

## Verification summary

- Prompt source anchors checked: **50**; missing: **0**.
- Source files cited by the report: all present.
- `lat.md` references checked: all present.
- Provider-visible stage tools: **20/20** have exactly one admitted registry entry.
- Duplicate/shadow stage registrations: **0**.
- Schema parity defects recorded: **F-12** (`assess_hive_siting` custom arguments).
- Live caller gaps recorded: **F-14** (`detailedNavSync`).
- Resolved flower-pollination seam (HI-05) confirmed present; not reopened.
- **AUD-02 is not open in current source:** `floweringHeatGroup` and `FLOWERING_HEAT_RULES` contain flower keys.

## Source anchor verification

| File | Anchors verified | Result |
|---|---|---|
| `src/farmbench/tools/registry.ts` | `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState` | present and exported |
| `src/farmbench/runner/tool-validation.ts` | `validateToolArgs` | present |
| `src/farmbench/tools/registry-types.ts` | `normalizeToolArgKeys` | present |
| `src/farmbench/runner/dispatcher.ts` | `invokeTool` | present |
| `src/farmbench/engine/transplants.ts` | `raiseTransplants`, `TRANSPLANT_CROPS`, `useTransplantBatch`, `transplantAlerts` | present and exported |
| `src/farmbench/tools/registry/crop-animal-expansion.ts` | `cropAnimalExpansionToolEntries` | present and exported |
| `src/farmbench/engine/crop-completion.ts` | `applyCropWorkOrderCompletion` | present |
| `src/farmbench/engine/protected-cultivation.ts` | `buildProtectedStructure`, `advanceProtectedNight`, `protectedYieldFactor`, `frostBufferC` | present and exported |
| `src/farmbench/engine/greenhouse-climate.ts` | `enableGreenhouseClimate`, `advanceGreenhouseNight`, `greenhouseDiseaseFactor`, `greenhouseSettlementDiseaseFactor` | present and exported |
| `src/farmbench/tools/registry/greenhouse.ts` | `greenhouseToolEntries` | present and exported |
| `src/farmbench/engine/labor-system.ts` | `createLaborSystem` | present |
| `src/farmbench/tools/registry-work-orders.ts` | `createIrrigateWorkOrder`, `createFertilizerWorkOrder`, `maybeActivateCropWorkOrder` | present and exported |
| `src/farmbench/engine/scheduler/index.ts` | `runScheduler` | present |
| `src/farmbench/engine/agronomy.ts` | `createAgronomySystem` | present |
| `src/farmbench/engine/bees.ts` | `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, `bloomSprayHiveRisk`, `POLLINATION_EFFECT_SENSITIVITY`, `WATER_HAUL_CENTS_PER_L` | present |
| `src/farmbench/engine/apiary-gates.ts` | `contractBloomSpray` | present |
| `src/farmbench/engine/apiary-quality.ts` | `driftExposureForPlacement` | present |
| `src/farmbench/engine/postharvest.ts` | `buildPostharvestLine`, `processHarvestLot`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | present and exported |
| `src/farmbench/tools/registry/market-channels.ts` | `marketChannelsToolEntries` | present and exported |
| `src/farmbench/tools/registry/markets-specialty.ts` | `specialtyMarketToolEntries` | present and exported |
| `src/farmbench/engine/market-sale-paths.ts` | `settledLotPriceCents` | present |
| `src/farmbench/engine/marketing-contracts.ts` | `settleDueCollections` | present |
| `src/farmbench/engine/buyer-standing.ts` | `buyerStandingBlock` | present |
| `src/farmbench/engine/observe.ts` | `buildObservation` | present and exported |
| `src/farmbench/engine/observe-alerts.ts` | `domainObservationAlerts` | present and exported |
| `src/farmbench/engine/ledger.ts` | `postLedgerEntry` | present |
| `src/farmbench/engine/scoring.ts` | `scoreFarmRun`, `computeDetailedNav` | present |
| `src/farmbench/engine/state/nav.ts` | `detailedNavSync` | present, exported, no source caller (F-14) |
| `src/farmbench/engine/state/invariants-extra.ts` | `assertGreenhouseState`, `assertExpansionState`, `assertHistoryAndGradedLots` | present |
| `src/farmbench/engine/crop-zones.ts` | `floweringHeatGroup`, flower crop zones | present |
| `src/farmbench/engine/certifications.ts` | compiled and present | present |
| `src/farmbench/engine/flower-contract.ts` | `FLOWER_GRADES`, `isFlowerCropId`, `FLOWER_SALE_UNIT`, `flowerHarvestReady` | present |
| `src/farmbench/engine/flower-enterprise.ts` | `flowerEnterpriseBudget`, `settleFloristDemand`, `FLORIST_DEMAND_MIN_BUNCHES` | present |
| `src/farmbench/engine/flower-quality.ts` | `advanceFlowerQuality`, `persistedFlowerSaleGrade` | present |
| `src/farmbench/engine/infrastructure-assets.ts` | `FLOWER_COOLER_BUILD_SPEC`, `flowerCoolerCapacityGate`, `buildFlowerCoolerStructure` | present |
| `src/farmbench/engine/pollination-crops.ts` | `CROP_POLLINATION`, `POLLINATION_EFFECT_SENSITIVITY` | present |

## Tool exposure and phase verification

| Tool | Domain | Phase | Registry entries | Provider-visible | Notes |
|---|---|---|---|---|---|
| `get_protected_structure_status` | `field_work` | `*` | 1 | yes | read-only |
| `get_climate` | `climate` | `*` | 1 | yes | read-only |
| `get_field_status` | `observe` | `*` | 1 | yes | read-only |
| `get_observation` | `observe` | `*` | 1 | yes | read-only |
| `get_profit_levers` | `finance` | `*` | 1 | yes | read-only |
| `raise_transplants` | `field_work` | `M/A/E` | 1 | yes | mutation |
| `plant_transplants` | `field_work` | `M/A/E` | 1 | yes | mutation; queued path F-01 |
| `build_protected_structure` | `field_work` | `M/A/E` | 1 | yes | mutation |
| `manage_greenhouse` | `field_work` | `M/A/E` | 1 | yes | mutation / status |
| `schedule_irrigation` | `field_work` | `M/A/E` | 1 | yes | mutation; requires pivot/water |
| `schedule_fertigation` | `field_work` | `M/A/E` | 1 | yes | atomic irrigation+fertilizer |
| `assess_hive_siting` | `apiary` | `*` | 1 | yes | read-only; schema F-12 |
| `harvest_field` | `field_work` | `*` | 1 | yes | mutation/order |
| `build_postharvest_line` | `field_work` | `M/A/E` | 1 | yes | mutation |
| `process_harvest_lot` | `field_work` | `M/A/E` | 1 | yes | mutation |
| `sell_direct` | `markets` | `M/A/E` | 1 | yes | mutation |
| `sign_specialty_contract` | `markets` | `M/A/E` | 1 | yes | mutation |
| `file_specialty_document` | `markets` | `M/A/E` | 1 | yes | mutation |
| `settle_specialty_contract` | `markets` | `M/A/E` | 1 | yes | mutation |
| `get_market_standing` | `markets` | `*` | 1 | yes | read-only |

No placeholder or duplicate registration was found for the stage names. All are admitted by `isAgentAdmitted` through `providerVisibleTools`.

## Schema and dispatcher parity

- `exportToolSchemas`, `validateToolArgs`, `normalizeToolArgKeys`, and `invokeTool` are wired.
- Stage tool schemas admit the primary action arguments and known aliases in validation.
- **F-12:** the generated closed schema for `assess_hive_siting` does not include `siteKind` / `site_kind` or `neighbourDistanceKm` / `distanceKm`, even though the handler reads them. This is the only stage schema-parity failure found.
- Caller price and grade attestations are removed/echoed through the shared validation policy (`CALLER_ATTESTATION_ARG_KEYS`, `unsupportedToolArgs`); flower settlement uses persisted grade/quote state, not caller labels.
- `TOOL_REGISTRY` has a uniqueness assertion; all 20 stage names have one entry.

## Persistence, invariants, and settlement checks

- `assertGreenhouseState` validates climate mode, set-point, humidity, target humidity, degree-hours, sticky count, beneficial releases and controller faults.
- `assertExpansionState` validates protected structures, their matching NAV assets and transplant batch bounds.
- `assertHistoryAndGradedLots` is present for flower/grade history and graded-lot durability.
- `postLedgerEntry` is the one ledger writer used by the inspected capital, input, labour and sale paths.
- `scoreFarmRun` and `computeDetailedNav` are the live scoring/NAV authorities; `structures` and `inventory` are included in the published NAV buckets. `detailedNavSync` is an unused exported wrapper (F-14).

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/spatial-realism.md` | yes |
| `lat.md/spatial-internals.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/validity.md` | yes |

All non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`, were read before source tracing.

## Resolved-items guard

- **HI-05** (flower pollination seam) is confirmed present: `CROP_POLLINATION` has both flower ids with density/sensitivity, and `requiredHivesPerAcre`/`canonicalPollinationFactor`/`bloomSprayHiveRisk` have live callers. It is not reported as open.
- The prompt's resolved items HI-06, HI-04 and AUD-03 are not reopened.
- The prompt's current note says AUD-02 (flowering heat keys) remains open. Current source has `FLOWERING_HEAT_RULES.cut_flowers` and `.sunflower_flowers` and `floweringHeatGroup` returns flower keys, so AUD-02 does not reproduce at the current symbol owner. No open finding is filed for it.

## Runtime status

- Runtime probe: **not performed**.
- `bun test` / full check chain: **not run**.
- Live model provider: **not invoked**.
- Therefore no claim is made that a source-valid path succeeds end-to-end in a 365-day run.

## Summary

- Source anchors checked: 50
- Missing anchors: 0
- Stage tools checked: 20
- Duplicate stage registrations: 0
- Runtime-probed claims: 0
- Source-verified findings: 14 (1 Critical, 6 High, 4 Medium, 3 Low)

---

## Post-remediation verification (2026-12-31)

All commands below were run from `/workspace/farmer-bench` with `timeout 180`.

### Regression suite

- `timeout 180 bun test tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts` — **22 pass / 0 fail** (covers F-01..F-14).
- `timeout 180 bun test tests/unit/engine/enh-flower-cost-stack.test.ts tests/unit/engine/frost-chain-readiness.test.ts` — **14 pass / 0 fail**.
- `timeout 180 bun test tests/flower-cooler.test.ts tests/unit/transplant-chill-settlement.test.ts` — **17 pass / 0 fail**.
- `timeout 180 bun test tests/unit/engine/greenhouse-climate.test.ts tests/unit/engine/specialty-settle-input.test.ts` — **34 pass / 0 fail**.
- `timeout 180 bun test tests/unit/v6-flower-farmer.test.ts tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — **28 pass / 0 fail**.
- `timeout 180 bun test tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` — **15 pass / 0 fail**.
- `timeout 180 bun test tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` — **15 pass / 0 fail**.
- `timeout 180 bun test tests/unit/engine/crop-animal-expansion.test.ts` — **17 pass / 0 fail**.
- `timeout 180 bun test tests/unit/crossfixes-codes-schema.test.ts` — **1 fail from unrelated concurrently added codes** (`TRAFFIC_OVERRIDE_NOT_EQUIPPED`, `COOP_MEMBERSHIP_INACTIVE`, ...); the two new codes introduced by F-05/F-08 (`CONTRACT_OVER_DELIVERY`, `DELIVERY_WINDOW_CLOSED`) are registered in `tool-codes.ts` and are not in the reported missing list.

### Static checks

- `timeout 180 bunx biome check <touched source/test files>` — no errors on the touched files after `--write` formatting (remaining diagnostics are pre-existing warnings / `noShadow` in untouched code regions).
- `timeout 180 bun run scripts/check-lat-coverage.ts` — completed; `lat.md/flowers.md` and `lat.md/crop-operations.md` updated for the new cost stack lines, bench grade promotion, and protected footprint.

### Notes

- The original "Runtime probe: none" audit header describes the 2026-12-29 evidence and is preserved under the pre-remediation snapshot in README.md.
- No golden/reference artifact was regenerated.
