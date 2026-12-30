# Gate 8 — Valued and refused correctly

Verdict: **Functional with two caveats.** Every outlet consumes the same
persisted lot truth on the 32 lb/bu basis and a caller label cannot upgrade a
lot. `light test weight` is unreachable for oats (F6) and safe-band drying
does not reach US No. 1 (F4).

Run identity: seed `1`, ruleset `standard`, canonical opening (`F-001`, 40 ac,
two zones), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon.
Evidence `source-verified`; catalog `committed-artifact`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `sell_contract`, `create_contract`/`forward_contract`, `haul_load`+`settle_elevator`, `donate`, `sell_product`, plus `get_market_report` readouts. |
| Registration and availability predicate | `TOOL_REGISTRY`; market/sales phase `M/A/E` (`sell_spot` etc.). |
| Handler | `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `community.ts`, `markets-specialty.ts`; all call `settledLotPriceCents` → `qualityAdjustedPriceCents` → `buildSettlementTicket`. |
| Engine mutation | Lots are priced from persisted `grade`, `moisturePct`, `testWeight`, `donRiskPct`, `bruisePct`, `germinationPct`, `refusalReason`, `programmeId`; the caller's grade string is a fallback only and is overridden by `effectiveGradeForLot` / `settlementGradeCapForLot`. |
| Scheduler / Night caller | Night market prices move; `settleLimitOrdersNight` prices limit fills with the same truth; elevator intake uses grain-handling profile. |
| Persisted state | `lot.grade`, `lot.moisturePct`, `lot.testWeight`, `lot.valueCents`, `lot.storageQuality`, `lot.wetHoldingHours`, `ledger`, `finance`. |
| Observation / alert | `get_market_report` shows grade/discount ladder; `settledLotPriceCents` returns `refusal`/`disposal` when refused. |
| Recovery action | Dry/aerate before sale; segregate/donate; re-scout. |
| Buyer / disposal gate | `cropQualityRefusal` (per-crop), `effectiveGradeForLot` (sample at mycotoxin ≥ 50), `sell_product` redirect for raw crop lots, refusal → `refusedSaleDisposal`. |
| Ledger / NAV settlement | `buildSettlementTicket` lines: gross, moisture shrink, drying charge, grade discount, cracked dockage, bin-mixing dockage, mycotoxin dockage, inspection, queue, handling, freight; `crop_sales`/`cash` posted once; `computeNav` marks remaining inventory at value. |
| Exact source symbol | `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#buildSettlementTicket`; `crop-quality.ts#settlementGradeCapForLot`, `#grainTestWeightBand`, `#harvestGradeForCrop`; `grade-discounts.ts#GRADE_DISCOUNTS`; `timing-curves.ts#contractSaleMode`, `#CONTRACT_FALLBACK_FACTOR`. |
| Evidence class | `source-verified`. |

## Truth-consistency checks

- **32 lb/bu basis:** `BUSHEL_WEIGHT_POUNDS.oats = 32`; `grainTestWeightBand('oats')`
  uses `base = 32` (derived 30–36), `minTestWeight = 30`,
  `topGradeFloor = min(58, 32) = 32`. No live oats call resolves to 56/60.
- **Moisture ceilings:** `grainMoistureBandsForCrop('oats')` =
  `gradeCeilingPct = min(15.5, 13) = 13`, `safeMaxPct = 13`,
  `dryingGatePct = 13`; `elevator_severe_moisture_pct = 16` → a lot >16%
  moisture grades `sample` in `settledLotPriceCents`.
- **Refusal shared across outlets:** spot, direct, elevator, contract, donation,
  and limit orders all call `settledLotPriceCents`/`effectiveGradeForLot`;
  an oats lot labelled `US No. 1` while persisted `sample` sells at the
  persisted grade.
- **Grade table:** `GRADE_DISCOUNTS` has `US No. 1` 0, `US No. 2` 0.02,
  `US No. 3` 0.05, `high moisture` 0.12, `light test weight` 0.08, `feed` 0.12,
  `sample` 0.15, `sprout_damaged` 0.25, `heat_damaged` 0.3.
- **Contract fallback:** `CONTRACT_DISCOUNTED_CROPS` includes `oats`;
  `contractSaleMode` → `spot_fallback` and `CONTRACT_FALLBACK_FACTOR = 0.8`
  when no signed buyer exists. Oats is not in `CONTRACT_SALE_STRICT_CROPS`, so
  there is no hard sale gate.
- **Straw byproduct:** a `straw_yielding` oats harvest mints a `straw-bedding`
  lot (`STRAW_HARVEST_RECOVERY_FRACTION = 0.85`, residue factor 0.9 on the 32
  lb/bu basis) which is never graded as oats.

## Caveats (F4, F6)

- **F4:** A high-moisture oats lot dried to 13% grades `US No. 2`, not
  `US No. 1`, because the drying/aeration/automation callers pass the safe-band
  max only for `sorghum`.
- **F6:** `grainTestWeightBand`'s derived minimum equals its `minTestWeight`
  (30), so `light test weight` (8% discount) cannot be produced for oats; the
  bottom of the band is `US No. 2`.

## Anti-laundering checks

- **Relabel:** `effectiveGradeForLot`/`settlementGradeCapForLot` cap from
  persisted state; a caller cannot upgrade.
- **Lot split:** each lot carries its own moisture/grade; splitting does not
  erase state (no split tool that copies grade).
- **Donation/feed diversion:** `donate` reads the same truth and books a
  loss/gift; feed sale prices off the same grade.
- **Second sale:** `assertLotSaleable` + inventory removal on sale prevents a
  second sale; `buildSettlementTicket` is one-shot per order.
- **Phantom nurse-crop lot:** `terminate_intercrop` mints no grain/straw lot.
