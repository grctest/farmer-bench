# Verification (alfalfa)

No runtime probe, test, lint, typecheck, `lat check`, full check chain, or live provider was executed in this audit. All claims below are source-derived; dispatcher success is explicitly not claimed.

## Source checks performed

- Read `prompts/consequences/crops/14-alfalfa.md`, `prompts/consequences/README.md`, non-test `lat.md/*.md` docs (crops, architecture, scoring, tool-catalog, tool-plumbing, tools, navigation, agent-readiness, remediation-state), root `README.md` and `CHANGELOG.md`, catalog `alfalfa.json` and `equipment.json` (`forage_cutter`).
- Verified by read/grep: `alfalfaEstablishmentFactor`, `alfalfaStandAgeFactor`, `alfalfaForageQuality`, `rotationQualityCreditEligibleSuccessor`, `rotationPathogenPressure`, `perennialStandValueCents`, `terminateIntercrop`, `grazeCoverCrop`, `intercropFactor`, `intercropAlerts`, `COVER_TERMINATION_CROP_IDS` (includes `alfalfa`), `harvestQualityOverlay`, `advanceStoredCropQuality`, `harvestToInventory`, `drydownMoisture`, `moistureDiscountCents`, `estimateFieldHarvestMoisturePct`, `siloHeatingRisk`, `binMixingSpoilageShare`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `contaminationDowngrade`, `createCropStand`, `stageForStandGdd`, `advanceStandDayWithClimate`, `settledLotPriceCents`, `GRADE_DISCOUNTS`, `buildSettlementTicket`, `settlementTicketForLot`, `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `normalizeToolArgKeys`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day-365 rollover carries stand age, thinning, missed-cut history, winterkill legacy, bale state, rotation legacy and receivables; the perennial stand is inherited, not reset.
- `alfalfaStandAgeFactor` reads `yearIndex - plantingYear + 1`, so age advances monotonically to the 0.65 floor.
- Duplicate completion is idempotent; `postLedgerEntry` appends once per charge; replay re-reads persisted stands, lots and ledger.

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; perturbation `baseline`; 365-day horizon (730+ days for stand-age and year-boundary statements); `realism_v1` advisory only. No probe executed for any seed.

## Per-gate evidence map

| Gate | Key symbol | Verdict |
|---|---|---|
| 1 Triggerable | `crop-completion.ts#applyCropWorkOrderCompletion` | Fully functional |
| 2 Immediate | `crop-quality.ts#alfalfaEstablishmentFactor` | Fully functional |
| 3 Progressive | `crop-quality.ts#alfalfaStandAgeFactor` | Fully functional |
| 4 Propagating | `crop-quality.ts#rotationQualityCreditEligibleSuccessor` | Partially functional |
| 5 Persistent | `crop-quality.ts#alfalfaStandAgeFactor` | Fully functional |
| 6 Observable | `intercropping.ts#grazeCoverCrop` (domain outcome unconfirmed) | Partially functional |
| 7 Recoverable | `intercropping.ts#terminateIntercrop` | Fully functional |
| 8 Valued | `crop-quality.ts#alfalfaForageQuality` | Partially functional |
| 9 Settled | `elevator.ts#buildSettlementTicket` | Fully functional |
| 10 Repeatable | `crop-valuation.ts#perennialStandValueCents` | Partially functional |

## Unverified items

- Dispatcher acceptance of late seeding, skipped/late cuts, wet bales, and unsigned buyer delivery (reachability is by schema/handler wiring, not by probe).
- Wet-bale combustion/refusal caller for hay lots; `mycotoxinRiskIndex` caller; premature-grazing domain outcome; generic-combine misuse consequence caller.
- Profitability of any alfalfa chain; price basis is the catalog 15,000¢/t spot figure with `confidence: low` provenance.
