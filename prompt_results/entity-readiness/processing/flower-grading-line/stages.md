# Stages: flower grading line

All rows `source-verified`. No runtime probe. Flower identity and grades: `src/farmbench/engine/flower-contract.ts` (`FLOWER_GRADES`, `FLOWER_SALE_UNIT`), `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; bench: `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES.flower_grading` (`:91-105`); value-added lines: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`:56-205`, `bouquet` at `:157-169`).

## Stage 1: Identity, catalog and discovery

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | **No `flower_grading_line` in `PROCESSING_LINES`**; a `flower_grading` postharvest bench exists | `value-added-processing.ts:56-205`; `postharvest.ts:91-105` |
| Reachable | `isPostharvestLineId('flower_grading')` is true; `build_postharvest_line` builds it | `postharvest.ts:342`, `:367-390` |
| Effective | Bench: 350,000c capital, 300 kg/day, 12 min/kg, 2c/kg energy, 15% premium, florist_a |
| Route | `processHarvestLot` accepts a flower lot only on this bench | `postharvest.ts:549-552` |

Verdict: **Partial** (F-01). The prompt's premise that no such line exists is true for the value-added register and false for the postharvest register.

## Stage 2: Intake and capacity

| Gate | Evidence | Symbol |
|---|---|---|
| Reachable | Flower lot in `bunch` unit, installed line, capacity, cash | `postharvest.ts:506-603` |
| Executed | Consumes up to `capacityKgPerDay`; records processed kg per day | `:557-593`, `:717-728` |
| Effective | Source lot, unit and quantity persisted on the graded lot | `:643-661` |
| Caller proof | Quantity is derived from the lot and capacity; no caller grade/quality/quantity | `:570-593` |
| Refusals | `NON_ORNAMENTAL_LOT`, `INVALID_UNIT`, `CAPACITY_EXCEEDED` | `:549-593` |

Verdict: **Pass** (bounded, source-based).

## Stage 3: Grading into florist a/b/c/cull

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Grade written on the graded lot | `postharvest.ts:649-651` |
| Effective | Flower grade is the persisted `lot.grade` or `storageQuality.flowerQuality.grade`, never a caller label | same |
| Ordering | `GRADE_DISCOUNTS` 0/0.08/0.22/0.65 for a/b/c/cull | `grade-discounts.ts#GRADE_DISCOUNTS` |
| Cull unsellable as premium | Cull can only go to the cull channel | `lat.md/flowers.md#Markets and settlement` |
| Caller override | None: no grade argument on the tool | `postharvest.ts:500-505` |

Verdict: **Pass**.

## Stage 4: Cooling and packing quality preservation

| Gate | Evidence | Symbol |
|---|---|---|
| Cooling | `hold_flowers` writes cooler setpoints; `flowerCoolingGate`/`flowerCoolerCapacityGate` require a serviceable cooler | `lat.md/flowers.md#Cooler capacity and enterprise budget` |
| Night decay | `advanceFlowerQuality` decays from holding conditions and vase life | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` |
| Packing | The bench has no pack step; packaging is a batch option on value-added lines (`packaged`) | `value-added-processing.ts:892`, `:1078-1080` |
| Cull cannot improve | Grade preservation means no upgrade by packing | `postharvest.ts:649-651` |

Verdict: **Partial** (F-02): cooling and packing live outside the grading bench.

## Stage 5: The bouquet value-added option

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `bouquet` is a value-added line with its own profile | `value-added-processing.ts:157-169` |
| Reachable | Must build the bouquet line, then process a flower lot | `:739`, `:887` |
| Effective | 0.92 yield, 40 min/kg, 4,200c/kg, 10-day shelf life |
| Caller proof | No caller price; input must be a flower lot | `:910-930` |
| As a step | **Not part of the grading bench** | `postharvest.ts:500-732` |

Verdict: **Partial** (F-03).

## Stage 6: Caller-proof pricing at every outlet

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `sell_direct`/`sell_product` and florist channels | `market-channels.ts`; `markets.ts` |
| Effective | `finishedGoodPriceCentsPerKg`, `settledLotPriceCents`, `GRADE_DISCOUNTS`, `buildSettlementTicket` | `value-added-processing.ts:206`; `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#buildSettlementTicket` |
| Caller proof | No caller price argument on the florist path; caller prices echoed as ignored | `lat.md/flowers.md#Markets and settlement` |
| Standing | Buyer standing moves price only within the published multiplier | `market-system.ts#counterpartySalePriceCents` |

Verdict: **Pass**.

## Stage 7: Nightly decay and shelf life

| Gate | Evidence | Symbol |
|---|---|---|
| Night caller | `advanceFlowerQuality` and `advancePostharvestNight` | `flower-quality.ts`; `postharvest.ts:739` |
| Effective | Warm/dry holding shortens vase life and downgrades at 35%/65% of initial life or 45%/25% damage; graded lots expire at 7 days | `lat.md/flowers.md#Quality, storage, and postharvest`; `postharvest.ts:199`, `:743-757` |
| Settled | Cash-neutral write-down | `postharvest.ts:759-778` |

Verdict: **Pass**.

## Stage 8: Labour, energy and packaging costs

| Gate | Evidence | Symbol |
|---|---|---|
| Effective | Labour `12 min/kg × POSTHARVEST_LABOUR_CENTS_PER_MINUTE` plus energy `2c/kg` | `postharvest.ts:594-600` |
| Settled | `labor`/`utilities` debits and `cash` credit | `:676-683` |
| Packing | Value-added packaging cost from `PACKAGING_COST_CENTS_PER_KG` when requested | `value-added-processing.ts:1025-1028` |
| Caller proof | No zero-cost label | same |
| NAV | Costs reach cash and lot value through the ledger | `scoring.ts#computeNav` |

Verdict: **Pass**.

## Stage 9: Observation and enabling tool

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_postharvest_status`, observation | `tools/registry/value-added-processing.ts`; `observe.ts#buildObservation` |
| Effective | Capacity, batches, age, shelf life, next tool | `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` |
| Sale dependency | Florist channels accept only florist grades; raw bunches are routed to the bench | `lat.md/flowers.md#Markets and settlement` |

Verdict: **Pass** (F-02 note: a raw bunch is not required to be graded before a florist sale if the lot already carries a florist grade).

## Stage 10: NAV and resale

| Gate | Evidence | Symbol |
|---|---|---|
| NAV | Line structure and graded lots counted once | `scoring.ts#computeNav` |
| Resale | Structure salvage through `sell_structure` | `postharvest.ts:459-497` |
| Invariants | `assertStateInvariants` covers inventory and the bounded processed map | `lat.md/invariants.md#Invariant hub` |
| Double count | Premium booked at processing (F-04) | `postharvest.ts:617-697` |

Verdict: **Partial** (F-04).

## Stage 11: Failure modes and recovery

| Guard | Code | Source |
|---|---|---|
| Unknown line/lot | `UNKNOWN_ID` (ambiguous, F-05) | `postharvest.ts:506-515` |
| Not a flower lot | `NON_ORNAMENTAL_LOT` | `:549-552` |
| Already graded | `ALREADY_GRADED` | `:519-535` |
| Reserved crop share | `PRECONDITION_FAILED` | `:536-547` |
| Capacity | `CAPACITY_EXCEEDED` | `:578-593` |
| No cash | `INSUFFICIENT_FUNDS` | `:601-603` |
| Warm/cull sale | Cull channel only; no premium upgrade path | `lat.md/flowers.md#Markets and settlement` |

Verdict: **Partial** (F-05).
