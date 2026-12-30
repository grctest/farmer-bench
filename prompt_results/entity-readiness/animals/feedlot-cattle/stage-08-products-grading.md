# Stage 08 — Products and quality grading

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | Feedlot sells `graded-carcass` (catalog price 210¢/lb) and `manure` | source-verified | `catalog/data/animals/animals.json:60-79`; `catalog/data/products/livestock.json:163` | Pass |
| Exposed | `MEAT_DRESSING_SHARE.feedlot = 0.62` is the published carcass conversion | source-verified | `engine/livestock-processing.ts#MEAT_DRESSING_SHARE` | Pass |
| Executed | `beefCarcassGrade` derives prime/choice/select/standard from persisted weight × market share, ration completeness, health and disease | source-verified | `livestock-processing.ts#beefCarcassGrade` | Pass |
| Executed | A higher grade pays more via `gradeMultiplier` (prime 1.0, choice 0.98, select 0.90, standard 0.72) | source-verified | `engine/grade-discounts.ts#GRADE_DISCOUNTS`; `market-sale-paths.ts#gradeMultiplier` | Pass |
| Executed | `beefCarcassGradeForHerd` reads `herd.avgWeightKg`, `herd.healthPct`, `herd.disease`, `herd.feedLot.components` — no caller label | source-verified | `livestock-processing.ts#beefCarcassGradeForHerd` | Pass |
| Executed | `send_to_processing` computes carcass pounds with `dressingShareFor(feedlot)=0.62`, multiplies by catalog price and grade | source-verified | `tools/registry/markets.ts` lines ~2120-2190; `animal-enterprises.ts#livestockProductLotAmounts` | Pass |
| Executed | `process_livestock` (animal-care) stamps the grade on the inventory lot and prices it with the same helper | source-verified | `tools/registry/animal-care.ts` lines ~1400-1445 | Pass |
| Executed | `manage_livestock action=processor_delivery` computes payout from live-weight `auctionBookValueCentsPerHead` (×0.74) instead of the carcass-lb basis | source-verified | `tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`; line ~765 | **Fail — FL-02** |
| Effective | Grade is persisted on the lot / herd before sale; sale consumes the persisted grade | source-verified | `animal-care.ts#processLivestock` (`processingQuality`, `grade` on lot); `sellLivestockProduct` | Pass |
| Effective | Caller `grade`, `avgWeightKg`, `weightKg`, price marks are ignored | source-verified | `markets.ts` `ignoredArgs`; `sellLivestockProduct` `ignoredCallerArgs` | Pass |
| Effective | Carcass outlet checks readiness (`NOT_READY`) and clinical/withdrawal/quarantine gates | source-verified | `markets.ts` `cullClassForHerd` check; `livestockSaleGate` | Pass (`send_to_processing` only) |
| Exposed | `processorDeliveryAcceptance` result returns `grade: input.carcassGrade ?? 'A'` | source-verified | `livestock-processing.ts:1089` | **Fail — FL-07** |

## Trace

1. `process_livestock` (animal-care) → `beefCarcassGradeForHerd` →
   `livestockProductLotAmounts({ basePriceCents: 210, basePriceUnit:'lb',
   headCount, avgWeightKg, grade, dressingShare: 0.62 })` → minted lot quantity
   in carcass lb with the grade and `processingQuality` stamped.
2. `send_to_processing` (markets) → `beefCarcassGradeForHerd` →
   `livestockProductLotAmounts(...)` → `payoutPerHead` = value/head; the
   receiver books a `processing` scheduled receivable; Night settles cash.
3. `manage_livestock action=processor_delivery` (depth) → same gate and
   acceptance, but payout per head = `auctionBookValueCentsPerHead ×
   gradeMultiplier`, where `auctionBookValueCentsPerHead` uses live pounds ×
   hard-coded 0.74 dressing.
4. Grade evidence: weight share ≥0.95 → prime; ≥0.85 → choice; ≥0.7 → select;
   incomplete ration or health <70 or disease → ceiling `standard`; 70–85
   health → ceiling `select`.

## Quantified disagreement (FL-02)

At 650 kg live, `feedlot`:
- `carcassWeightLb(650)` = 650 × 2.20462 × 0.62 ≈ 888.5 lb → prime pays
  ≈ 186,585¢/head before lot-level terms.
- `auctionBookValueCentsPerHead` = 650 × 2.20462 × 210 × 0.74 ≈ 222,700¢/head
  → ~19% more for the same animal and grade.

## Verdict

**Partially functional** — grading and the main carcass lot basis are
state-derived and grade-priced, but the alternate carcass outlet settles on a
different weight basis (FL-02).
