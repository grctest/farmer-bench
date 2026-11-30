# Verification (sugar beet)

No runtime probe, test, lint, typecheck, `lat check`, full check chain, or live provider was executed in this audit. All claims below are source-derived; dispatcher success is explicitly not claimed.

## Source checks performed

- Read `prompts/consequences/crops/13-sugar-beet.md`, `prompts/consequences/README.md`, non-test `lat.md/*.md` docs (crops, architecture, scoring, tool-catalog, tool-plumbing, tools, navigation, agent-readiness, remediation-state), root `README.md` and `CHANGELOG.md`, catalog `sugar_beet.json` and `equipment.json` (`beet_defoliator_lifter`).
- Verified by read/grep: `sugarBeetQuality`, `sugarBeetGradeForMeasuredQuality`, `sugarBeetValueFactorForMeasuredQuality`, `rootHoldingWindowStatus`, `rootHoldingAlerts`, `advanceStoredCropQuality`, `harvestQualityOverlay`, `rotationPathogenPressure`, `headerCoversCrop`, `checkMachineConfigure`, `CONTRACT_GATED_CROPS` (= `CONTRACT_DISCOUNTED_CROPS`), `CONTRACT_SALE_STRICT_CROPS`, `contractSettlementMode`, `contractSaleMode`, `CONTRACT_FALLBACK_FACTOR`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `calibratedPlantingYieldFactor`, `soilTemperatureGate`, `PLANTING_SLOPES`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `contaminationDowngrade`, `createCropStand`, `stageForStandGdd`, `advanceStandDayWithClimate`, `harvestToInventory`, `settledLotPriceCents`, `GRADE_DISCOUNTS`, `buildSettlementTicket`, `settlementTicketForLot`, `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `normalizeToolArgKeys`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day-365 rollover carries clamp `storageQuality`, sample lots, field history, plow obligation and receivables; no reset hook was located.
- `advanceStoredCropQuality` caps cumulative loss at 0.95 and drops zero-quantity lots; duplicate completion is idempotent.
- `postLedgerEntry` appends once per charge; replay re-reads persisted lots and ledger.

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; perturbation `baseline`; 365-day horizon (730 days for rotation/year-boundary statements); `realism_v1` advisory only. No probe executed for any seed.

## Per-gate evidence map

| Gate | Key symbol | Verdict |
|---|---|---|
| 1 Triggerable | `crop-completion.ts#applyCropWorkOrderCompletion` | Fully functional |
| 2 Immediate | `crop-quality.ts#sugarBeetQuality` | Fully functional |
| 3 Progressive | `crop-quality.ts#advanceStoredCropQuality` | Partially functional |
| 4 Propagating | `crop-quality.ts#rotationPathogenPressure` | Fully functional |
| 5 Persistent | `crop-quality.ts#rootHoldingWindowStatus` | Fully functional |
| 6 Observable | `crop-quality.ts#rootHoldingAlerts` | Partially functional |
| 7 Recoverable | MISSING clamp-protection work order | Partially functional |
| 8 Valued | `timing-curves.ts#contractSettlementMode` | Partially functional |
| 9 Settled | `elevator.ts#buildSettlementTicket` | Fully functional |
| 10 Repeatable | `crop-quality.ts#rotationPathogenPressure` | Partially functional |

## Unverified items

- Dispatcher acceptance of out-of-window planting, generic-lifter harvest, clamp holds, and unsigned `coop_contract` delivery (reachability is by schema/handler wiring, not by probe).
- Cash effect of a value factor above 1 through `settledLotPriceCents`.
- Defoliation-timing gate caller; clamp-protection action (absent); plow-obligation enforcer.
- Profitability of any beet chain; fixed-cost/yield calibration is externally sourced with `confidence: low` provenance.
