# Verification — pumpkin

This pass was **source-only**. No runtime probe, fixed-seed dispatcher call, test, lint, typecheck, `lat check`, full check or live provider was executed. The operator did not authorize a probe. Every assertion below is **source-verified** unless marked **committed-artifact** or **historical**.

## Run identity re-checked

| Field | Value | Basis |
|---|---|---|
| Seed | `1` (repeats `2`, `3` deferred to replay) | run identity |
| Ruleset | `standard` | run identity |
| Opening scenario | `buildStartingState` builds the single starting lease and `buildOpeningStripZonesForField` materialises opening zones | source-verified |
| Observability / detail | `full` / `herd` | run identity |
| Perturbation | `baseline` | run identity |
| Difficulty / stance | `standard` / `pragmatist` | run identity |
| Horizon | 365 days; 730 for year-boundary | run identity |
| Opening NAV | read from `computeNav(state)`; **not re-probed** | source-verified helper, value unmeasured |

## Source-derived checks performed

| # | Check | Result |
|---|---|---|
| 1 | `catalog/data/crops/pumpkin.json`: base 10 °C, upper 32 °C, 1,100 GDD, planting May 10–Jun 10, optimum May 15–30, harvest Oct 1–20, `pollination_dependent`, base price 4 c/lb, yield ceiling 25,000 lb/ac | Matches prompt except the soil gate (12 °C, below) |
| 2 | `PLANTING_SLOPES.pumpkin`: `optimalDay 142`, loss 0.003 early / 0.006 late, `minSoilTempC 12`; `pumpkin` is **not** in `CALIBRATED_PLANTING_WINDOWS` | Confirmed; whole-field and zoned planting use `plantingDateYieldFactor` fallback |
| 3 | `plantingSeedbedAssessment` / `validateZonePlant` emit `cold_seedbed` warning and `COLD_SEEDBED_ZERO_YIELD` refusal when predicted seed quality ≤0 | Confirmed; 12 °C gate published in `plantingWindowsForCrop` |
| 4 | `hasOpenContractForCrop` reads only `state.market.contracts`; `signedSpecialtyContracts` is a separate seam | Confirmed (`crop-completion.ts:492`) |
| 5 | `CONTRACT_SALE_STRICT_CROPS` includes `pumpkin`; `contractSaleMode('pumpkin', false)` → `no_contract`; `contractSettlementMode` uses `CONTRACT_FALLBACK_FACTOR` 0.8 | Confirmed (`timing-curves.ts`) |
| 6 | `harvestWindowBlock` returns `null` for `crop.id` not in `{dry_bean, sugar_beet}` and `year_offset 0` | Confirmed; pumpkin window advisory only |
| 7 | `pumpkinFrostInjuryPct` = `round(min(40, nights*4))`; `pumpkinFrostGradeCeiling` B at 10, C at 25; used in `harvestQualityOverlay` and `crop-zone-commit` for 14-day sub −1 °C counts | Confirmed |
| 8 | `harvestQualityOverlay` produce branch sets `quantityFactor = 1 - frostInjury/100`, `valueFactor` with a 0.3 cap; `immature` requires `!mature`; harvest requires `stage === 'mature'` | Confirmed; `immature` unreachable |
| 9 | `harvestQualityOverlay` `handHarvestHandling === 'rough' ? 18 : 0`: no production caller | Confirmed by `rg` across `src/farmbench` |
| 10 | `produceHoldingLoss`: base `min(1, hours/336)*0.22`, `timeFactor = min(1, hours/48)`, `chillingPct = clamp((10-temp)*4*timeFactor, 0, 30)` | Confirmed; base flat after 14 days |
| 11 | `advanceStoredCropQuality` produce branch writes `storageLossPct`, `chillingPct`, `grade`, `valueCents` | Confirmed (`crop-quality.ts` 1480–1520) |
| 12 | `postharvestProduceGrade` maps storage loss ≥0.25→`C`, ≥0.10→`B`, `chillingPct>0`→`chilled`; `processHarvestLot` does not block `UNSOUND_LOT_GRADES` or `refusalReason` | Confirmed; F-01 open |
| 13 | `lotGradeHoldQuarantineBlock` refuses `rotted` and any persisted `refusalReason` | Confirmed (`food-safety.ts:625`) |
| 14 | `settledLotPriceCents` applies `GRADE_DISCOUNTS` (chilled 0.25, rotted 0.40, immature 0.20, B 0.10, C 0.28) and `noContractRefusal` names `sign_forward_contract` | Confirmed; phantom tool |
| 15 | `TOOL_REGISTRY` contains no `sign_forward_contract`; `ENABLING_TOOL_NAME_ALIASES` has no alias | Confirmed |
| 16 | `specialtyIdentityGates('fresh_pumpkin', record)` has no gate for its three documents; returns `allMet=true` | Confirmed; F-02 open |
| 17 | `plantingWindowDeadlines` iterates `cropIdsForField` = zones/history; a bare field yields no deadline | Confirmed |
| 18 | `advanceZoneTick` / `crop-zone-commit` do not call `writeCarryOverFieldMarker`; `applyCropStandTick` does at day 365 Night | Confirmed; zone marker gap |
| 19 | `marketPriceUnit('pumpkin')` returns `'bu'`; `marketPriceForLot` checks lot unit equality | Confirmed; F-13 open |
| 20 | `handHarvestCrewCovers` is called only in `createHarvestWorkOrder` (whole-field) and `harvestGateOutcome` (contractor path); not in `createZonedHarvestWorkOrder` | Confirmed; F-04 open |

## Replay and year-boundary assertions (source-derived, not run)

- **Replay:** dispatcher idempotency key = `callId + content hash(tool, args, phase, round)`; `settledLotIds` prevents duplicate specialty settlement of the same lot; `processHarvestLot` rejects `ALREADY_GRADED`; `postLedgerEntry` is once per settled sale.
- **Duplicate completion:** `processHarvestLot` refuses a second pass on a graded lot; `assertStateInvariants` checks inventory and storage state.
- **Year boundary (day 365):** whole-field `applyCropStandTick` writes an `unharvested_pumpkin` no-yield row; zoned stands do not (F-12). `fieldHistory` keeps four seasons; `storageQuality` persists across the boundary; `refusalReason`/grade persist.
- **730-day:** `requiredHarvestHorizonDays('pumpkin', 0)` is null → `harvestHorizonDaysForCrop` = 365; no 730-day-specific state exists for pumpkin.

## Explicit non-re-probed statements

- No `plant_field`, `harvest_field`, `hold_produce`, `sell_direct`, `sell_spot`, `settle_specialty` or `process_harvest_lot` call was executed, so no terminal NAV, cash or yield figure is claimed.
- The opening NAV was not computed at runtime.
- The `standard` vs `realism_v1` difference (zone/grid frost and humidity seams) was not probed; only that opening zones exist in `buildStartingState` was confirmed from source.
- Seeded weather sequences (frost nights, precipitation) were not enumerated; the source formulas above are sufficient to bound the outcomes.

## Residual risk / unverified

- Exact integer settlement under the seeded 1, 2, 3 weather streams (frost night counts, harvesting day, market price) is unmeasured; all formulas are bounded and integer-rounded but a probe is needed to confirm a full 365/730-day NAV trace.
- Whether a real provider actually reaches the zoned harvest path for pumpkin depends on `availableToolsForState` and the agent's choice; the tool exists and is default-shaped, but no agent run was observed.
