# Verification

## Method

Source-only audit of `/workspace/farmer-bench` (git HEAD `688b1b415`). No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.

## Authorized probe evidence

None. Runtime behaviour is **not re-probed**.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Product-path anchors exist | `grep` for each named symbol | All present: `estimateDrying`, `safeStorageMoisture`, `wetBinSpoilageBu`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `dryGrainLot`, `preSaleStorageRiskView`, `storageValueCents`, `aerateGrainLot`, `binEntryAllowed`, `clearWetClockIfDry`, `storageAirForDay`, `storageCapacityAvailable`, `storageOverflowBu`, `storageCapacityWorkOrderBlock`, `storageToolEntries`, `advanceStoredCropQuality`, `produceHoldingLoss`, `produceHoldingProfileForCrop`, `postharvestProduceGrade`, `processHarvestLot`, `advancePostharvestNight`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `advanceForageNight`, `baleForage`, `forageAlerts`, `FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`, `dairyTankTick`, `tankDumpNotice`, `milkGrade`, `TANK_TEMP_SAFE_MAX_C`, `milkSccDiscountFactor`, `advanceHoneyStorage`, `apiaryStorageQuality`, `honeyGrade`, `flowerCoolerSpoilageFactor`, `flowerCoolingGate`, `flowerCoolerCapacityGate`, `bushelOnlyLotBlock`, `NON_BUSHEL_LOT_CODE`, `gradeDiscountFromPriceCents`, `contaminationDowngrade`, `failedLotPriceCents`, `elevatorSettlementTicketId`, `fishLienSaleGuard`, `fishPondStatus`, `fishGrade`, `fishProvisionalPrice`, `resetFoodBankIntake`, `resolveDonationLot`, `postharvestAlerts`, `noticeEnablingTool` |
| Sale gate uses co-storage uplift | read `drying.ts:1465-1473` | `ownRisk` + `coStoredMycotoxinRisk` |
| Pre-sale readout context | read `drying.ts:1780-1791` | Uses `mycotoxinRiskContextForLot` (profile/DON/aeration) but no mates (F1) |
| Next-day spoilage | read `drying.ts:1801-1812` | Default prep multiplier, wet-bin curve only (F2) |
| Dockage readout | read `observe-views-slices.ts:316-329` | Third formula, 20 C, no profile (F3) |
| Caller attestation discarded | read `tool-validation.ts:77-105` | Grade/moisture/health/price echoed, never authoritative |
| Ledger once/balanced | read `ledger.ts:147-260` | Closed-period throw, balance, monotone ids, `onceKey` |
| Implementation-map docs | directory listing | Four named documents absent |

## Replay and year-boundary assertions (source-derived, not executed)

- Seeds 2/3: deterministic ordering and seeded draws; no replay run.
- 730 days: lot stamps and Night ordinals are absolute/monotone; no replay run.
- `realism_v1` zone moisture was not exercised.

## Explicit non-re-probed statements

- No tool, dispatcher call or provider call was made.
- No test/lint/typecheck/`lat check` was run (batch rules).
- F1–F3 are static readout-vs-gate findings; their runtime effect is inferred.
- Economic results are source conclusions, not measured runs.
