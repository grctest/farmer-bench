# Runtime probe transcript (seed `1`)

Executed 2026-12-29 with Bun 1.5.0. Scripts lived under `/tmp`; nothing inside the
repository was modified. No model provider was called. Every probe used the deterministic
seed `1`; `createMarketSystem().run` was invoked with `seed: '1'`.

## 1. Wet holding and Night shrink

```text
advanceWetHoldingClocks([10 h lot], 8)              -> wetHoldingHours: 18
advanceWetHoldingClocks(..., 40)                    -> limitsReached: [{lotId:"L-WET", limitHours:48}]
night (20% / 30 C / 20 h held, grain_bin_hopper)    -> quantity 500 -> 485
ledger posting                                      -> losses debit / inventory credit (storage loss)
dispatcher: get_storage_status                      -> OK (mycotoxinSampleGradeThreshold 50)
dispatcher: manage_storage aerate 12 h              -> OK; moisture 20 -> 19.2; quantity 500 -> 495 (dry-matter conservation)
dispatcher: 3 x end_phase (night runs)              -> clock morning day 2; quantity 495 -> 480
```

## 2. Bin mixing and silo heating

```text
BIN_MOISTURE_SPREAD_LIMIT_PCT       2
binMixingSpoilageShare(2)            0
binMixingSpoilageShare(6)            0.16
binMixingSpoilageShare(10)           0.25
binMixingSpoilageShare(100)          0.25
binMixingSpoilageLoss(333, 0.16)     53  (Number.isSafeInteger: true)
siloHeatingRisk(20.5, 21, 25)        true
siloHeatingRisk(20, 25, 25)          false
siloHeatingRisk(15.5, 15.5, 13, oilseed=true)  true

mixed bin (20% + 14%, 500 bu each):
  after night  L-A 500 -> 395 grade sample; L-B 500 -> 395 grade sample
  grainNightShrinkLoss: loss 105, mixingShare 0.16 (80 mixing + 4 wet, x1.25 storage-sensitive)
heated lot (21% / 25 C / 30 h):
  quantity 500 -> 484; SILO_HEATING notice realizedLossCents 600
```

## 3. Mycotoxin and sample-grade gate

```text
SAMPLE_GRADE_MYCOTOXIN_THRESHOLD   50
MYCOTOXIN_RISK_COEFFICIENT         0.02
mycotoxinRiskIndex(20, 20, 48)     57.6
mycotoxinRiskIndex(15, 20, 48)      9.6
mycotoxinRiskIndex(20, 20, 48, equilibrium 13)  0
effectiveGradeForLot(20% / 20 C / 48 h)   "sample"
effectiveGradeForLot(14% / 18 C / 0 h)    "US No. 1"
settledLotPriceCents(sample, quote 500)   price 425  (15% haircut)
settledLotPriceCents(US No. 1, quote 500) price 500

sell_spot (100 bu, 20% / 48 h): code OK
  grade sample, mycotoxinRisk 58, mycotoxinSuspect true,
  priceCentsPerUnit 460, effectivePriceCentsPerUnit 391, netRevenueCents 33,376
sell_spot + caller grade "US No. 1": identical (grade sample, net 33,376)
sell_spot + caller priceCentsPerUnit 9999: INVALID_SALE / CALLER_PRICING_IGNORED
sell_spot + caller valueCents 999999:      INVALID_SALE / CALLER_PRICING_IGNORED
```

## 4. Flower cut window and harvest grade

```text
cut_flowers windows      Jun 1-20, Jul 1-20, Aug 1-20, Sep 1-20
flowerCutWindowAllows(180, windows)  false   (gap between June 20 and July 1)
flowerCutWindowAllows(20, windows)   false
flowerHarvestGrade healthy           florist_a
flowerHarvestGrade delayed 12d       florist_c
flowerHarvestGrade damaged           cull
evaluateFlowerQuality                grade florist_a, vase 8
persistedFlowerSaleGrade({grade: florist_a, snapshot: florist_c})  florist_c
FLOWER_GRADES  [florist_a, florist_b, florist_c, cull]
```

### Flower outlet timing (built cooler 3.5 °C / 92.5% RH)

```text
sell_direct florist_direct, relabel (stamp a, snapshot c) -> OK, grade florist_c,
  price 553 c/bunch, revenue 110,600 c (200 bunches)
sell_direct florist_direct, snapshot cull                 -> UNACCEPTED_GRADE,
  disposal true, 200 bunches removed, cost 5,000 c
sell_direct flower_cull, snapshot cull                    -> OK, price 159/bunch, rev 31,800
sell_direct florist_direct, no cooler                     -> COOLING_REQUIRED
sell_spot on flower lot                                   -> NON_BUSHEL_LOT
```

## 5. Warm-hold decay

```text
no_cooler (24 C / 55% RH)  day 1 florist_b vase 3.3; day 2 cull vase 0; days 3-8 cull 0
cooler (4 C / 90% RH)      d1 florist_a 7; d2 florist_a 6; d3 florist_b 5;
                           d4 florist_b 4; d5 florist_b 3; d6 florist_c 2; d7 florist_c 1;
                           d8 cull 0
monotonic (grade index non-decreasing, vase non-increasing): true

advanceStoredCropQuality, cooler 3.5 C:
  night 1  grade florist_a vase 7 qty 800 value 400,000
  night 2  grade florist_a vase 6 qty 800 value 400,000
  night 3  grade florist_b vase 5 qty 792 value 396,000  (1% write-down)
```

## 6. Booked vs realized

```text
degraded corn (20% moisture, 48 h held, one Night):
  lot: qty 485, valueCents 291,000, grade US No. 3, effectiveGrade sample
  sell_spot -> code OK
    grade sample, mycotoxinRisk 68, price 460, effectivePrice 379,
    gross 171,407, scaleShrinkPct 6.75, paidQuantity 452.2625,
    dryingFee 14,550, revenue 156,857, net 156,457, cash delta +156,457
    lot consumed

sound corn (14% moisture, 0 h held):
  lot: qty 500, valueCents 300,000, grade US No. 1
  sell_spot -> code OK, grade US No. 1, price 460, gross 230,000,
    scaleShrink 0, dryingFee 0, net 229,425, cash delta +229,425

scoreFarmRun(saleState, degradedState, 'completed'):
  opening.inventory 300,000 -> terminal.inventory 291,000
```

## 7. Existing unit tests (current tree, `bun test`)

```text
tests/unit/engine/enh-storage-quality-cascade.test.ts   8 pass
tests/unit/engine/enh-storage-quality-outlets.test.ts   6 pass
tests/unit/engine/finaleng-don-risk.test.ts             4 pass
tests/unit/w3-storage.test.ts                           pass
tests/unit/flowers.test.ts                              pass
tests/unit/engine/crop-protection-harvest-mistakes.test.ts pass
tests/flower-cooler.test.ts                             10 pass, 1 fail
  FAIL "a refused flower lot is disposed without a cooler"
    expected "OK", received "UNACCEPTED_GRADE"  (F-02)
```