# Verification — canola (spring type)

## Execution limits (explicit)

No runtime probe, dispatcher call, test, lint, typecheck, `lat check`, full check chain, or live provider was executed for this audit. All findings are **source-verified** from current `src/` files, with committed reference artifacts treated as **historical/committed-artifact** only. No source, test, catalog, config, prompt, `lat.md/`, README or CHANGELOG file was modified; writes were confined to `prompt_results/consequences/crops/08-canola/`.

## Run identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; seeds `2` and `3` for repetition, 730 days for year-boundary claims, `realism_v1` only for crusting and small-seed storage seams. No probe was authorized, so no seed was actually executed.

## Source checks performed

- Read `canola.json` (60 bu/ac at 1,050¢/bu, 5.5 lb/ac, 0.65 stand, N reference 80, no credit, GDD 5/30/1100, Mar 15–Apr 15 window, Jul 25–Aug 15 harvest) and the pumpkin/sunflower catalog entries for comparison; confirmed canola `base_price.unit = 'bu'`.
- Confirmed every cited `src/...#symbol` by declaration search. All prompt anchors resolved except the negative legume-credit claim, which was verified by absence: canola has no entry in `LEGUME_N_CREDIT_LB_AC` and is the sole member of `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS`.
- Verified live callers for `pollinationFactor`/`pollinationSensitivity('canola')`, `siloHeatingRisk` via `market-system.ts`, `shatterLossFactor` via `crop-completion-harvest.ts:573`, `settledLotPriceCents`, `contractSaleRefusal`, `identityPreservedSettlementCents`, `buildSettlementTicket`, `replantTriggered`, `beeHazardYieldFactor`.
- Verified the absence claims: no canola-specific pod-shatter stand field or alert; no caller-price path in `settledLotPriceCents`; no legume credit on either the N or the quality surface.
- Read non-test `lat.md/` docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `crops.md` and `crop-operations.md`) as the current implementation map; prior reports were not used to establish status.

## Symbols verified (representative)

`TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`, `exportToolSchemas`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `autoResumeDecision`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `plantingFrostStandFails`, `soilTemperatureGate`, `calibratedPlantingSoilTempGate`, `calibratedPlantingYieldFactor`, `crustingEmergenceLossFraction`, `frostKillFactor`, `floweringHeatYieldFactor`, `FINAL_PLANTING_DAYS`, `FINAL_PLANTING_VOID_FACTOR`, `replantTriggered`, `replantEconomics`, `pollinationSensitivity`, `pollinationFactor`, `beeHazardYieldFactor`, `CROP_POLLINATION`, `rotationPathogenPressure`, `rotationQualityCreditEligibleSuccessor`, `refinedRotationQualityFactor`, `LEGUME_N_CREDIT_LB_AC`, `legumeNCreditForCrop`, `shatterLossFactor`, `combineLossFromSettings`, `headerMismatchOutcome`, `harvestToInventory`, `applyHarvestCompletion`, `applyCropWorkOrderCompletion`, `advanceStoredCropQuality`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binMixingSpoilageShare`, `binSpoilageLossBu`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `settledLotPriceCents`, `contractSaleMode`, `contractSaleRefusal`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `CONTRACT_DISCOUNTED_CROPS`, `identityPreservedSettlementCents`, `settlementTicketForLot`, `buildSettlementTicket`.

## Year-boundary and replay assertions (source-derived, not executed)

- At day 365/730, `fieldHistory` retains four seasons and rotation pressure still reads the tight-canola legacy; no silent-reset writer exists.
- An unharvested canola stand creates no inventory lot: `harvestToInventory` is reached only through work-order completion.
- Failed-stand value is zero via the growing-crop value path; damaged lots survive through `advanceStoredCropQuality` under its loss cap.
- Dispatcher idempotency and snapshot dedup prevent double-posting of seed, pollination, spoilage or NAV; `assertStateInvariants` re-runs on persisted reads.
- `scoreFarmRun` uses opening vs terminal bases consistently; bankruptcy detection is state-derived, never caller-supplied.

## Seed/ruleset identity

`standard` ruleset keeps the field-level path so hashes stay frozen; `realism_v1` adds zone/grid seams, and unknown labels are rejected by run-config resolution. Reference economics are committed-artifact data, not re-probed results.

## Unverified items

- Runtime reachability of the public dispatcher for every listed tool (not authorized).
- `realism_v1` zone/grid crusting and small-seed storage seams.
- Per-acre canola margin with vs without hired hives, and `canola_oil` premium realization.
- Whether a post-remediation build adds a dedicated pod-shatter mutation; this audit reflects the current checked-out source only.
