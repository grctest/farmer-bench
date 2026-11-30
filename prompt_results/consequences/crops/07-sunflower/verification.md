# Verification — sunflower

## Execution limits (explicit)

No runtime probe, dispatcher call, test, lint, typecheck, `lat check`, full check chain, or live provider was executed for this audit. All findings are **source-verified** from current `src/` files, with committed reference artifacts treated as **historical/committed-artifact** only. No source, test, catalog, config, prompt, `lat.md/`, README or CHANGELOG file was modified; writes were confined to `prompt_results/consequences/crops/07-sunflower/`.

## Run identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; seeds `2` and `3` for repetition, 730 days for year-boundary claims, `realism_v1` only for pollination/head-rot weather seams. No probe was authorized, so no seed was actually executed.

## Source checks performed

- Read the three catalog crops (`sunflower.json`, `canola.json`, `pumpkin.json`) and `catalog/grain-handling.json` for units and handling classes; confirmed sunflower `base_price.unit='lb'`, `yield_ceiling` 2,200 lb/ac, oilseed handling, `storage_sensitive` flag.
- Confirmed every cited `src/...#symbol` exists by declaration search: 110 anchors were checked; the only prompt-anchor mismatch was `CONTRACT_GATED_CROPS`, actually declared in `engine/timing-curves.ts:1037`.
- Verified live callers for `pollinationFactor` and `POLLINATION_EFFECT_SENSITIVITY.fs25_boosted`, `siloHeatingRisk` (via `market-system.ts:541` and `drying.ts:952`), `settledLotPriceCents`, `identityPreservedSettlementCents`, `buildSettlementTicket`, `replantTriggered`, `grainNightShrinkLoss`, `beeHazardYieldFactor`.
- Verified the absence claims: `sclerotiniaDiseasePressure` has a single production settlement call under `dry_bean` (`crop-completion-harvest.ts:984`); no bird-damage loss symbol exists in `harvest.ts`, `crop-completion-harvest.ts` or `phenology.ts`.
- Read non-test `lat.md/` docs `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `crops.md`, `crop-operations.md`, `season-workflows.md`, `environmental-systems.md`, `state-seams.md` as the current implementation map; prior reports were not used to establish status.

## Symbols verified (representative)

`TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `providerVisibleTools`, `TOOL_REGISTRY`, `invokeTool`, `runTick`, `endPhase`, `buildObservation`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `autoResumeDecision`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `calibratedPlantingYieldFactor`, `frostKillFactor`, `floweringHeatYieldFactor`, `shatterLossFactor`, `replantTriggered`, `replantEconomics`, `pollinationSensitivity`, `pollinationFactor`, `beeHazardYieldFactor`, `rotationPathogenPressure`, `sclerotiniaDiseasePressure`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `siloHeatingRisk`, `SILO_HEATING_OILSEED_THRESHOLDS`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `settledLotPriceCents`, `settlementTicketForLot`, `buildSettlementTicket`, `identityPreservedSettlementCents`, `legumeNCreditForCrop`, `stateHash`, `writeSnapshotImpl`.

## Year-boundary and replay assertions (source-derived, not executed)

- At day 365/730, `fieldHistory` retains four seasons and `rotationPathogenPressure` still reads the Sclerotinia host group; no silent reset writer exists.
- Unharvested sunflower creates no inventory lot: `harvestToInventory` is reached only through work-order completion.
- Failed stand value is zero via `growingCropValueCents`; damaged lot value survives through `advanceStoredCropQuality` with a 0.95 loss cap.
- Dispatcher idempotency key and `writeSnapshotImpl` `(run_id, tick, state_hash)` dedup prevent double-posting; `assertStateInvariants` re-runs on persisted reads.
- `scoreFarmRun` uses opening vs terminal bases consistently; bankruptcy detection is state-derived, not caller-supplied.

## Seed/ruleset identity

`standard` ruleset keeps field-level path so hashes stay frozen; `realism_v1` adds zone/grid seams, and `resolveRunConfig` rejects unknown labels. Reference economics (`docs/reference/scripted-year-baseline.json`) are unprofitable at seeds 1 (−23,045,970), 2 (−27,508,202) and 3 (−16,597,981) cents; these are committed-artifact data, not re-probed results.

## Unverified items

- Runtime reachability of the public dispatcher for every listed tool (not authorized).
- `realism_v1` zone/grid frost and head-rot weather seams.
- Per-hectare sunflower margin with vs without hired hives, and IP oil premium realization.
- Whether a post-remediation build changes the dry-bean-only Sclerotinia branch; this audit reflects the current checked-out source only.
