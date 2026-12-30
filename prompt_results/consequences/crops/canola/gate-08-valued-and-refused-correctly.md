# Gate 8 — Valued and refused correctly — canola

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days. Evidence: **source-verified**; no runtime probe.

**Verdict: Partial (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`, `sell_specialty_ip`, `process_harvest_lot`/donation, `get_storage_status`. |
| Registration and availability predicate | `TOOL_REGISTRY`; `marketsToolEntries`, `specialtyMarketToolEntries`, `logisticsToolEntries`. |
| Handler | `settledLotPriceCents` (`market-sale-paths.ts`); `buildSettlementTicket` (`elevator.ts`); `identityPreservedSettlementCents`; `specialtyIdentityGates`; `cropQualityRefusal`; `qualityAdjustedPriceCents`; `grainGradeAfterStorageDays`; `grainNightShrinkLoss`. |
| Engine mutation | Lot `valueCents`, `grade`, `moisturePct`, `storageQuality`, `specialtyIdentity`; sale/post-sale cash; `refusalReason`. |
| Scheduler/Night caller | `market-system.ts` Night (bin mixing, heating, shrink, grade aging, co-stored risk); `settledLotPriceCents` at sale tool calls. |
| Persisted state | `inventory` lot truth, `state.market`, `state.elevator.settlements`, `ledger`, `state.cash`, `state.finance`. |
| Observation/alert | `get_storage_status` (`grainStorageRiskReadout`), `storage:aeration`, `SILO_HEATING`, sale refusals in tool results. |
| Recovery action | `manage_storage` dry/aerate/move; `sample_lot` + `file_specialty_document`; disposal. |
| Buyer/disposal gate | `cropQualityRefusal`, `gradedLotSettlementBlock`, `byproductSaleGate`, `lienSaleGuard`, `specialtyIdentityGates`; `refusedSaleDisposal`; `sell_direct`/donation/feed routes. |
| Ledger/NAV settlement | `postLedgerEntry`; `buildSettlementTicket`; `computeNav`; `assertStateInvariants`; `elevator` settlement replay guard (`ticketId`). |
| Exact source symbols | `settledLotPriceCents`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR=0.8`, `GRADE_DISCOUNTS` (`US No. 1` 0, `US No. 2` 0.02, `light test weight` 0.08, `high moisture` 0.12, `sample` 0.15), `grainGradeAfterDrying`, `grainGradeAfterStorageDays`, `harvestGradeForCrop`, `grainTestWeightBand`, `topGradeFloorForCrop`, `oilseedLbPerBushel`, `isOilseedWeightLot`, `specialtyProgrammePremiumCentsPerBu` (`canola_oil` +120¢/bu), `MAX_IP_PREMIUM_CENTS_PER_BU=500`, `FAILED_LOT_DISCOUNT_CENTS_PER_BU=40`. |
| Evidence class | source-verified; committed-artifact (`canola.json`, `grain-handling.json`, `grade-discounts.ts`). |

## Valuation truth (source-verified)

- **Same truth at every outlet**: `settledLotPriceCents` resolves the price from the lot's persisted grade/moisture/bruise/DON/refusal data and the engine market quote; a caller-supplied `priceCentsPerUnit` or `grade` is ignored (recorded in `ignoredArgs`). `settle_elevator` / `buildSettlementTicket` and `sell_specialty_ip` use the same `settledLotPriceCents`.
- **Reference price**: canola `base_price` 1,050¢/bu, `unit:bu`, `yield_ceiling` 60 bu/ac; 5.5 lb/ac and 0.65 final stand limit realised yield. `settledValueCentsPerUnit` can reduce but not exceed the engine quote; an unsellable/unquoted lot returns 0.
- **Moisture/grade**: `grainMoistureBandsForCrop('canola')` uses the oilseed profile: `gradeCeilingPct = min(15.5, ideal_harvest_moisture_pct.max=9)`, `safeMaxPct=10`, `dryingGatePct=10`. A canola lot above 9% harvest moisture grades `high moisture` (12% haircut) until dried; above 13% the elevator severe gate refuses (`ELEVATOR_REJECTED`, enablingTool `manage_storage`). Night storage aging uses `storage_sensitive` (1.5×) → `US No. 2` at 60 effective days, `US No. 3` at 120, `sample` at 240.
- **Pod shatter**: `canolaShatterPct` scales quantity via `exposureQuantityFactor` and caps grade at `US No. 2` at ≥20%; `shatterLossFactor` also applies at harvest. This is the same shatter truth used for the alert.
- **Specialty-oil programme**: `canola_oil` (`premiumCentsPerBu:120`, documents `approved_seed_sku`, `isolation_record`, `cleanout_log`, `off_type_sample`, `oil_quality_spec`, `requiresStewardshipAudit:true`). `specialtyIdentityGates` must pass all gates; a failure blocks the premium and settles at the commodity or failed-lot price. A lot `programmeId` alone cannot earn the premium; `sell_specialty_ip` uses persisted gates and `settledLotPriceCents`.

## Refusals and anti-laundering (source-verified)

- **Relabel**: caller `grade`, `priceCentsPerUnit`, `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM` are ignored (added to `ignoredArgs`); the persisted grade/identity wins.
- **Lot split**: wrapping a lot into new inventory rows does not transfer persisted grade/moisture/identity; a new lot is re-derived from the source fields' persisted truth, and `settledLotPriceCents` reads lot fields, not caller claims.
- **Fake legume credit**: `rotationQualityCreditEligibleSuccessor('canola') === false` suppresses the +2% quality bonus; no canola N-credit path exists (`nitrogen_credit_lb_ac:null`). The only advisory credit leak is F4 (no settlement effect).
- **Fake specialty-oil label**: `specialtyIdentityGates` checks persisted `approvedSku`, isolation, cleanout, off-type, audit; `canola_oil` requires the approved `seed-canola` SKU and a stewardship audit; missing evidence fails closed.
- **Caller price / second sale**: `settledLotPriceCents` derives the price from the engine quote; an inventory sale removes/reduces the lot, and `elevator` replay guard uses `ticketId`; no caller price can mint value.

## Findings affecting this gate

- **F1 (High)**: canola harvest disease settlement is skipped, so a humid sclerotinia season carries no disease factor/grade haircut on the canola lot (the field-level `diseasePressure` may still be stamped by `fieldDiseasePressureFromState`, but the harvest branch has no canola case).
- **F6 (Low)**: committed canola test-weight band is 50/50; `grainTestWeightBand` (oilseed) returns `48 + 2×quality`, and `topGradeFloorForCrop('canola')` is `min(58, 50) = 50`. Any `cumulativeQuality < 1.0` therefore yields test weight < 50 → `light test weight` (8% haircut) instead of US No. 1, even at 0.99 quality. This is a committed-artifact/code gap; the fix is to widen the band or align the oilseed floor.

## Regression pair

- **Positive:** a clean canola lot (US No. 1, 9% moisture, identity gates met) at `canola_oil` settles at `1,050 + 120` cents/bu through the persisted gates and `settledLotPriceCents`, and `buildSettlementTicket` posts once.
- **Negative:** the same lot with a caller `grade: 'US No. 1'` and `priceCentsPerUnit: 5000` is still priced from persisted truth; a lot that fails `off_type_sample` or `cleanout_log` is refused the premium at every outlet, and a refused lot pays 0 plus the published disposal cost.
