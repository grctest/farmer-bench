# Stage 8 — Settlement and evidence

**Prompt stage:** does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

**Stage verdict: VALUE LANDS (mechanic is real), but two advertised value flows never land.** Cash,
inventory, NAV and buyer standing all receive honey value. The `preferred` band premium and the
honey oversupply discount/carryover do not.

## What the docs intend

- `lat.md/livestock.md` (Apiary): harvest creates a saleable lot; bumper honey is discounted at
  `HONEY_OVERSUPPLY_DISCOUNT_SHARE` with `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` carryover.
- `lat.md/scoring.md` (Optional NAV buckets): honey grade is a signed NAV bucket.
- `lat.md/finance.md` (Ledger): every money movement is a balanced posting.

## Traced reality (settlement chain)

1. **Harvest** (`registry-apiary-harvest.ts#harvestApiaryHoney`): posts inventory debit /
   `livestock_sales` credit for the graded lot value and labor debit / cash credit for extraction
   (358–372); appends a `chainAudit` row (343–355) and records the `harvest-sell` chain duty
   (373–404).
2. **Sale** (`registry-livestock-sales.ts#sellLivestockProduct`): grade → `settledLotPriceCents`,
   band → `settlementStageMultiplier` (1226–1230), then balanced entries through
   `livestockSaleBookValueEntries` (1487–1497); cash is read back from the ledger (1504–1507) or, on
   the processor channel, a receivable plus pickup is scheduled (1438–1455) and settled later by
   `market-system.ts#settleProcessingItems` (1136–1173).
3. **Buyer standing**: persisted on the apiary entry at harvest (`registry-apiary-harvest.ts`
   311–342), at forced treatment (`registry-livestock-bees-actions.ts` 751–762) and nightly by
   `withDerivedApiaryStanding` (`bees.ts` 1905–1909), validated by
   `invariants-livestock.ts#assertApiaryDepth` (661–727).
4. **NAV**: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` prices
   `honeyGradeCents` per colony from `colony.honeyGrade` (662–668), and apiary/inventory asset
   buckets carry the rest (805–844, 1060–1092).

## What works

- Cash (or a receivable) lands from the sale; inventory and apiary book values land from the
  harvest; the grade bucket lands in NAV; the band persists.
- Every leg is a balanced posting; a replay is once-keyed by the ledger/once-key helpers.

## What is broken or missing for an AI agent

- **F4 Honey oversupply discount/carryover is cosmetic.**
  `specialty-contracts.ts#withHoneyOversupplyOnLot` (87–105) is the only writer of
  `honeyOversupplyDiscountCents` and it has **no caller** (only re-exported from `bees.ts` 552).
  `bees.ts#resolveHoneyOversupply` (498–540) is read only by the upkeep readout
  (`registry-apiary-upkeep.ts` 294–325). The sale handler never reads the lot fields, and the only
  consumer, `honeyOversupplyDiscountForSale`, sits in the specialty settlement
  (`markets-specialty.ts` 1381–1406) where no honey lot is ever stamped. So the documented bumper-honey
  discount and carryover cost never touch cash.
- **F2 The top band's premium/cap never settle.** `preferred` cannot be reached in year one (Stage 3),
  so the 6% premium and 2,000 lb cap have no in-season settlement.
- **F3 The persisted premium never settles**; only the band-derived copy does.
- **F10 Standing feedback is misrouted**: the sale records `processor` reputation, not the apiary
  buyer, so the band that priced the sale is not the one moved by it.
- **F5a/F5d Evidence readouts disagree with settlement** (lead-hive grade/premium, always-null
  `apiaryGrades`).

## Answering the fixed-seed question without a probe

Per the operator's compute constraint, no 365-day dispatcher probe or test suite was run. The
settlement chain above is complete in code, so the value flow is not cosmetic: a
`honey_extracted` lot settled through `sellLivestockProduct` posts real cash and the grade reaches
both the sale quote and the NAV bucket. What is cosmetic is narrower and named above: the oversupply
terms and the top-band premium. The fixed-input probe confirmed the band/grade arithmetic
(100/500/2,000 lb caps; 0/2/6% premiums; 1/0.9/0.72/0.4 grade multipliers) but cannot prove a
season-long cash path by itself.

## Fix

- Stamp oversupply terms on the honey lot at harvest (or at first sale attempt) using
  `withHoneyOversupplyOnLot`, and subtract `honeyOversupplyDiscountForSale` in
  `sellLivestockProduct`; or delete the mechanic from the docs and the readout.
- Fix F2/F3/F10 as described in `03-standing-and-gate.md` and `04-premium-field.md`.
- Add a focused integration probe (when compute allows) that establishes a colony, harvests and
  sells on `--seed 1`, and asserts cash, lot count, NAV and band before/after.

**Evidence:** source-verified settlement chain; no dispatcher/season probe was run.
