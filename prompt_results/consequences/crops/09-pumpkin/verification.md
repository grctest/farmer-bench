# Verification — pumpkin

## Execution limits (explicit)

No runtime probe, dispatcher call, test, lint, typecheck, `lat check`, full check chain, or live provider was executed for this audit. All findings are **source-verified** from current `src/` files, with committed reference artifacts treated as **historical/committed-artifact** only. No source, test, catalog, config, prompt, `lat.md/`, README or CHANGELOG file was modified; writes were confined to `prompt_results/consequences/crops/09-pumpkin/`.

## Run identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; seeds `2` and `3` for repetition, 730 days for year-boundary claims, `realism_v1` only where zone/grid frost or humidity seams matter. No probe was authorized, so no seed was actually executed.

## Source checks performed

- Read `pumpkin.json` (25,000 lb/ac at 4¢/lb, GDD 10/32/1100, May 10–Jun 10 window, Oct 1–20 hand-pick, N reference 100, no credit, `pollination_dependent`) and the pumpkin produce profile in `grain-handling.json` (produce class, 168–336 h holding, 10–13 C / 70–75% RH, sub-10 C chilling risk, null grain-drying gates).
- Confirmed every cited `src/...#symbol` by declaration search. The only prompt-anchor mismatch was `GRADE_DISCOUNTS`, defined in `engine/grade-discounts.ts` rather than `engine/market-sale-paths.ts` (F-PK-03, link drift only).
- Verified live callers for `produceHoldingLoss` (holding/outcome path), `postharvestProduceGrade` (grading path), `hold_produce` (conditions tool), `pollinationFactor`/`pollinationSensitivity('pumpkin')`, `contractSaleRefusal`/`contractSaleMode`, `settledLotPriceCents`, `identityPreservedSettlementCents`, `buildSettlementTicket`, `replantTriggered`, `beeHazardYieldFactor`.
- Verified the absence claims: no `bruisePct`-style handling-loss symbol in harvest, postharvest or quality modules; no pumpkin-named frost fruit-injury grade; no pre-loss handling/spray-drift alert for pumpkin.
- Read non-test `lat.md/` docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `crops.md` and `crop-operations.md`) as the current implementation map; prior reports were not used to establish status.

## Symbols verified (representative)

`TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`, `exportToolSchemas`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `autoResumeDecision`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `plantingFrostStandFails`, `soilTemperatureGate`, `calibratedPlantingYieldFactor`, `FINAL_PLANTING_DAYS`, `FINAL_PLANTING_VOID_FACTOR`, `replantTriggered`, `replantEconomics`, `frostKillFactor`, `floweringHeatYieldFactor`, `WATER_STRESS_KY`, `applyCropNutrientUptake`, `harvestQualityOverlay`, `produceHoldingProfileForCrop`, `produceHoldingLoss`, `postharvestProduceGrade`, `GradedLotState`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `POSTHARVEST_LABOUR_CENTS_PER_MINUTE`, `pollinationSensitivity`, `pollinationFactor`, `bloomSprayHiveRisk`, `beeHazardYieldFactor`, `CROP_POLLINATION`, `rotationPathogenPressure`, `diseaseIntervalInoculum`, `ROTATION_INTERVAL_YEARS`, `harvestToInventory`, `applyHarvestCompletion`, `applyCropWorkOrderCompletion`, `advanceStoredCropQuality`, `contractSaleMode`, `contractSaleRefusal`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `CONTRACT_DISCOUNTED_CROPS`, `CONTRACT_SALE_STRICT_CROPS`, `SPECIALTY_PROGRAMME_TERMS`, `identityPreservedSettlementCents`, `settledLotPriceCents`, `settlementTicketForLot`, `buildSettlementTicket`, `traceabilityComplete`, `GRADE_DISCOUNTS`.

## Year-boundary and replay assertions (source-derived, not executed)

- At day 365/730, `fieldHistory` retains four seasons and rotation pressure still reads the pumpkin legacy (interval 2); no silent-reset writer exists.
- An unharvested pumpkin field creates no inventory lot: `harvestToInventory` is reached only through work-order completion.
- Failed-stand value is zero via the growing-crop value path; over-held lots survive with accrued loss through `advanceStoredCropQuality` and the graded shelf-life stamps.
- Dispatcher idempotency and snapshot dedup prevent double-posting of seed, labour, holding decay, spoilage or NAV; `assertStateInvariants` re-runs on persisted reads.
- `scoreFarmRun` uses opening vs terminal bases consistently; bankruptcy detection is state-derived, never caller-supplied.

## Seed/ruleset identity

`standard` ruleset keeps the field-level path so hashes stay frozen; `realism_v1` adds zone/grid seams, and unknown labels are rejected by run-config resolution. Reference economics are committed-artifact data, not re-probed results.

## Unverified items

- Runtime reachability of the public dispatcher for every listed tool (not authorized).
- `realism_v1` zone/grid frost and humidity seams for fruit injury.
- Per-acre pumpkin margin with vs without pollination contract, and `fresh_pumpkin` premium realization.
- Whether a post-remediation build adds bruise or frost-injury symbols; this audit reflects the current checked-out source only.
