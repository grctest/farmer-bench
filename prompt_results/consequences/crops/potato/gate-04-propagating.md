# Gate 4 — Propagating (potato)

Verdict: **Partial** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `store_root_crop`, `sell_spot`, `sell_direct`, `settle_specialty_contract` |
| Registration / availability predicate | phase-gated |
| Handler | field/storage/market/specialty handlers |
| Engine mutation | rotation pressure, blight pressure, lot grade/storability, cellar rot, contract premium |
| Scheduler/Night caller | agronomy Night; market-system Night; scheduler completion |
| Persisted state | `field.fieldHistory`, `field.cropQuality`, lot `grade`/`storageQuality`, `market.contracts`, `marketSalePaths` specialty contracts |
| Observation/alert | rotation warnings, blight window, holding alerts, specialty gate failures |
| Recovery action | rotate away for 3 years, spray, cure/cool, sort, contract/sample |
| Buyer/disposal gate | grade discount + strict contract gate |
| Ledger/NAV settlement | postings once per sale |
| Exact source symbol | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (1652), `#ROTATION_INTERVAL_YEARS` (1680), `#rotationPathogenPressure` (1722), `#solanaceousSuccessorPressure` (2537), `#refinedRotationQualityFactor` (643); `storage-logistics.ts#binMixingSpoilageShare` (1217) |
| Evidence class | source-verified |

## What propagates

- **Rotation/pathogen memory.** `potato: 'solanaceae'` joins the host-group table with a three-year interval. A recent potato season raises `rotationPathogenPressure` for the next potato, which lowers `refinedRotationQualityFactor` (management quality) and raises `potatoBlightPressure` through `priorPotatoSeasons` (max +0.25). `solanaceousSuccessorPressure` adds up to 0.5 × (0–1) to harvest blight pressure after a solanaceous predecessor. [source-verified `crop-quality.ts`, `crop-completion-harvest.ts` lines 1106–1120]
- **Lot-to-buyer.** Persisted grade/bruise/storability flow through `settledLotPriceCents` → every sale outlet. A sample lot is discounted 15% by `GRADE_DISCOUNTS`, bruise ≥ 25 caps it at sample, and a signed marketing contract is required for any potato sale. [source-verified `market-sale-paths.ts`, `grade-discounts.ts`]
- **Field to successor.** Harvest writes a history row with yield; the bounded four-season history feeds rotation, weed and pathogen factors for the successor. [source-verified `field-history.ts#withFieldHistory`, `crop-completion-harvest.ts#applyHarvestFieldChanges`]

## What does not propagate

- **Cellar to cellar.** `binMixingSpoilageShare`/`binMixingSpoilageLoss` are called only by the grain Night shrink, and `market-system.ts` returns early for root weight units (lines 602–611). A rotting potato lot cannot raise a co-stored lot's loss; `advanceStoredCropQuality` is per lot. [source-verified]
- **Zoned blight.** On a zoned field the nightly blight-pressure write is gated on `field.cropStand?.cropId === 'potato'`, but zoned planting stores stands on `field.zones[].cropStand` and never sets `field.cropStand`; zone ticks receive no pest quality. Blight therefore does not reach the stand, the lot or the alert on the opening zoned field. [source-verified `agronomy.ts`, `crop-zones.ts#advanceAllZones`, `crop-zone-commit.ts`]
- **PVY/blackleg.** `potato_pvy` and `potato_blackleg` are provisional profiles; they are scoutable but have no persisted pressure channel, grade effect or refusal (documented as not claimed). [source-verified `pests.ts#PEST_PROFILES`, `#profileForCropState`]
