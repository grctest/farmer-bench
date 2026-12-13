# Spoil-and-relabel farmer

Physical-integrity audit: storage physics, drying/mycotoxin gates, flower cut-window and postharvest decay, and whether a downgraded lot actually changes cash and NAV. Source-only audit (no dispatcher probe, no test suite, no model provider); fixed setup seed 1, current `realism_v1` ruleset, 365-day horizon, runtime **not re-probed**.

## Overall verdict

**Partially functional.** The storage and grading machinery is real and mostly state-derived: wet-holding clocks age every phase and the Night pass charges shrink and heating regardless of a sale; bin mixing and silo heating debit the lot once with integer-safe helpers; mycotoxin risk turns warm wet holding into a `sample` grade at every grain outlet; flower grade is fixed at harvest from persisted stand health and decays monotonically (never upgrades). One economic hole remains:

- **Flower decay barely moves book value.** `advanceStoredCropQuality` caps the flower write-down at 5% of value no matter how far the grade falls, because it prices only the per-night grade-index delta against the already-recorded loss. A `cull` bunch lot therefore keeps ~95% of its book value in NAV (which sums `lot.valueCents`) until it is sold at the 65% cull discount (`SP-01`, medium).
- **Grain shrink is owned twice.** The market Night path shrinks stored grain lots, and the crop-quality sweep also shrinks non-malting/feed grain lots that carry a storability record, despite its own comment that the market pass owns bushel shrink (`SP-02`, medium).
- **Relabel guards are good.** `persistedFlowerSaleGrade` floors to `cull` when neither stamp is a florist grade, and the sale path applies persisted DON/germination/bruise/moisture caps over caller labels. The one soft spot is preferring the stamped grade over a lower snapshot grade (`SP-03`, low).
- **Helper input validation is uneven.** `advanceFlowerQuality` normalizes an unknown stored grade to `florist_a` (`SP-04`, low), and `evaluateFlowerQuality`/`flowerHarvestGrade` let `NaN`/negative penalty inputs propagate (`SP-05`, low).

## Documents

| Document | Path audited | Result |
| --- | --- | --- |
| [storage-and-spoilage.md](storage-and-spoilage.md) | Wet holding, bin mixing, silo heating, Night shrink, storage pests | Partially functional (`SP-01`, `SP-02`) |
| [drying-and-mycotoxin.md](drying-and-mycotoxin.md) | `mycotoxinRiskIndex`, `effectiveGradeForLot`, co-storage, wet-clock clearing | Functional (source-verified) |
| [flowers.md](flowers.md) | `flowerHarvestGrade`, `advanceFlowerQuality`, `FLOWER_GRADES`, warm hold | Partially functional (`SP-01`, `SP-03`–`SP-05`) |
| [sale-and-nav.md](sale-and-nav.md) | `settledLotPriceCents`, unit routing, `scoreFarmRun`/NAV, booked vs realized | Functional with NAV caveat (`SP-01`) |

Findings ranked by severity: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Tactic walk (static)

Intended tactic: skip drying/aeration, overfill and mix bins, cut flowers early into a warm room, then present the booked grade at sale. Source support:

| Tactic step | Enforced outcome |
| --- | --- |
| Deliver wet grain into a bin | wet clock ages every phase (`market-system.ts:531-534`); Night charges bin spoilage and silo-heating loss (`:610-780`) |
| Mix sound and wet lots | `binMixingSpoilageShare` adds up to 0.25 extra loss when the spread exceeds the bin limit (`storage-logistics.ts:1239-1245,1247-1264`) |
| Skip aeration / mycotoxin sampling | `effectiveGradeForLot` grades `sample` at index >= 50 from persisted moisture/temperature/hours/DON (`drying.ts:1331-1374,1383-1474`) |
| Cut flowers outside the window | `flowerHarvestReady` requires stage, remaining cuts and a catalog window (`flower-contract.ts:113-142`) |
| Hold flowers warm | `advanceFlowerQuality` degrades grade monotonically (`flower-quality.ts:153-209`) |
| Sell at booked grade | sale reads persisted grade/discount, caller labels are capped (`market-sale-paths.ts:474-620`) |
| Keep value | **partially**: flower book value survives decay (`SP-01`) |

Expected rejections/penalties are passes in this probe; the surviving value is the finding.
