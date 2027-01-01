# Verification

Remediation verified on 2026-12-31 against the current `src/`, `lat.md/` and
`tests/` tree. Original source-only audit (2026-12-29) is preserved at the bottom
of this file.

## Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-feed-hazard-auditor-farmer.test.ts` | 11 pass, 0 fail (46 `expect()` calls) |
| `bun test tests/unit/engine/livestock-mitigation.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-feed-hazard-auditor-farmer.test.ts tests/unit/engine/livestock-mitigation.test.ts` | 23 pass, 0 fail |
| `bun test tests/ration-copper-safety.test.ts tests/unit/entity-readiness/equipment-tmr-mixer.test.ts` | 27 pass, 0 fail |
| `bun test tests/unit/enabling-tool-integrity.test.ts tests/unit/v6-observation-schema.test.ts` | 31 pass, 0 fail |
| `bun test tests/unit/engine/livestock-nutrition-water.test.ts` | 16 pass, 0 fail |
| `bunx biome check src/farmbench/engine/livestock-depth.ts src/farmbench/engine/livestock-tick.ts src/farmbench/engine/observe-alerts.ts src/farmbench/tools/livestock/registry-livestock.ts src/farmbench/tools/livestock/registry-livestock-followups.ts src/farmbench/tools/registry/inputs.ts src/farmbench/tools/livestock/livestock.ts tests/unit/agent-readiness-v6-feed-hazard-auditor-farmer.test.ts` | 0 errors; 17 pre-existing warnings |
| `lat check` | 262 pre-existing errors (unchanged before/after); no error references `lat.md/nutrient-herd-detail.md` |

### Regression test coverage

`tests/unit/agent-readiness-v6-feed-hazard-auditor-farmer.test.ts` covers:

- `F4`: `FEED_HAZARD_LOT` severity/enabling-tool projection, exported+validated
  feed opt-ins, damp-lot notice in the observation, copper head-loss write-off and
  repeat-dose idempotency.
- `F5`: catalog-SKU hazard probe (positive and clean negative), real cattle-grain
  lot above safe dose triggering the Night downgrade and notice, clean hay lot
  staying quiet.
- `F6`: `mix_tmr` quarantine/contamination refusal and suspect-assay propagation;
  secondary `feed` component quarantine refusal.
- `F7`: zero-value dispose without throwing (ledger unchanged) and positive-value
  balanced losses/inventory disposal.

### Pre-existing unrelated failures observed

The following failures were observed in repository tests outside this scope and
were not caused by the changed files:

- `tests/unit/engine/livestock-husbandry-rewards.test.ts`: 2 failures
  (`minerals` action expected `OK` but returns `COPPER_TOXICITY`; broiler cold
  mortality test).
- `tests/unit/tools/registry-inventory.test.ts`: 2 failures (canonical tool union
  and `sell_structure` validation).
- `tests/unit/engine/implementation-gaps-closure-phase2.test.ts`: 7 failures
  (unrelated vet/pregnancy/land/variety paths).

Per the task guardrails, no unrelated code was modified.

## Source anchors exercised by the remediation

| Anchor | File | Change |
|---|---|---|
| `FEED_HAZARD_PROFILES` / `feedHazard` / `feedHazardLotNotice` | `src/farmbench/engine/livestock-depth.ts` | catalog-keyed probe; optional explicit notice trigger |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts` | builds full hazard trigger for probe/wet/damp/spoilage/copper |
| `NOTICE_TOOL_BY_CODE` / `HIGH_SEVERITY_NOTICE_CODES` | `src/farmbench/engine/observe-alerts.ts` | `FEED_HAZARD_LOT` mapped to `manage_livestock`, high severity |
| `feedLivestock` | `src/farmbench/tools/livestock/registry-livestock.ts` | copper write-off, per-head exposure dose, secondary component quarantine/assay gate |
| `feedSafetyFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts` | zero-value dispose guard |
| `mix_tmr` | `src/farmbench/tools/registry/inputs.ts` | component quarantine/assay rejection and worst-assay propagation |
| `livestockToolEntries` description | `src/farmbench/tools/livestock/livestock.ts` | feed opt-in args named |
| `feedHazard` description | `lat.md/nutrient-herd-detail.md` | documents catalog-keyed table |

---

## Pre-remediation verification (2026-12-29, preserved)

Source-only re-verification on 2026-12-29 against the then-current `src/` and
`lat.md/` tree. **No runtime probe was run** (no dispatcher, no `bun test`, no check
chain, no live provider).

### Run parameters (pre-remediation)

- Seed: none (no runtime artifact produced).
- Ruleset: from source — `realism_v1`
  (`src/farmbench/engine/run-config.ts#resolveRunConfig`); livestock detail
  `individual` (`#resolveLivestockDetail`).
- Opening scenario / horizon: the benchmark 365-day / 4-phase / 1,460-tick season
  (`README.md`). No trial executed.
- Committed artifacts (e.g. the reference-year seeds 1–3 baseline) are `historical`
  context only and were not used as current status evidence.

### Source anchors checked (pre-remediation)

| Anchor | File present | Symbol present | Exported | Caller/occurrence |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger` | yes | yes | yes | called in `feedHazardLotNotice` |
| `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice` | yes | yes | yes | called in `livestock-tick.ts#advanceHerdForTick` |
| `src/farmbench/engine/livestock-depth.ts#feedHazard` | yes | yes | yes | called in `livestock-tick.ts`, `livestock-movements.ts`, `feedHazardTrigger` |
| `src/farmbench/engine/livestock-depth.ts#feedSafetyAssay` | yes | yes | yes | called in registry-livestock, followups, movements, sale-gate, automation |
| `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` | yes | yes | yes | called in `registry-livestock.ts#feedLivestock`, consultation |
| `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` | yes | yes | yes | called in `livestock-tick.ts#advanceHerdForTick` |
| `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` | yes | yes | yes | called in foundation, observes, depth, livestock-ration |
| `src/farmbench/engine/livestock-reserves.ts#conditionDrift` | yes | yes | yes | called in `livestock.ts` |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | yes | yes | yes | called in `livestock-tick-helpers.ts#settleMortality` |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | called in `livestock.ts#updateLivestock` |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | called via `grainStorageRiskReadout` / `mycotoxinRiskContextForLot` |
| `src/farmbench/engine/drying.ts#preSaleStorageRiskView` | yes | yes | yes | called in `registry/observability.ts#observabilityToolEntries` |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | yes | yes | called in markets, logistics, market-channels |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | called in `market-system.ts#createMarketSystem`, drying, forage, infrastructure |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes | called in `market-system.ts#createMarketSystem` |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` | yes | yes | yes | **no live caller** (proposal helper only) |
| `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | called in market-system, crop-quality, observe-views-slices, storage |
| `src/farmbench/engine/market-system.ts#createMarketSystem` | yes | yes | yes | Night storage aging/heating/shrink |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | Night `advanceStoredCropQuality` |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | called in `agronomy.ts` |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes | yes | registers `get_storage_status` |
| `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | yes | yes | yes | `livestockToolEntries` |
| `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` | yes | yes | no (module-private) | dispatched by `manageLivestock` |
| `src/farmbench/tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup` | yes | yes | no (module-private) | dispatched as `manage_feed_safety` |
| `src/farmbench/tools/registry/storage.ts#storageToolEntries` | yes | yes | yes | registers `manage_storage` |
| `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | yes | yes | yes | registers `mix_tmr` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `get_observation` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | all settlement |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | terminal scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | tick/snapshot gate |
| `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk` | yes | yes | yes | called in observe, observe-alerts, followups |
| `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` | yes | yes | yes | called in tick, movements, feed handler |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | yes | yes | called in `events.ts` own roll path |

### Pre-remediation zero-caller / dead helper found

- `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` and
  `SILO_HEATING_EVENT_PROPOSAL` have no production caller (the tick uses
  `siloHeatingRisk` per lot). Documented in stage 6; not a blocker.
- `feedHazard`'s ingredient table had no matching catalog SKU (F5) — the helper had
  callers but its comparison keys never matched, so its ingredient branch was
  effectively dead.

### Pre-remediation lat.md references resolved

| Reference | Resolved |
|---|---|
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |
| `README.md`, `CHANGELOG.md` | yes |

### Pre-remediation method notes

- All files were read directly (`sed`/`grep`/`rg`) — no semantic search needed.
- Evidence classes used: `source-verified` (all findings); `historical` for the prior
  report's claims and the committed reference baseline. No `runtime-probed` claim is
  made.
- No modifies were made to `src/`, `tests/`, catalogs, config or `lat.md/`.
