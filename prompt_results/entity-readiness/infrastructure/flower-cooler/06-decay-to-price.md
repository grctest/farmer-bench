# 06 — Decay-to-price

**Verdict:** Fully functional (source-verified).

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Grade table | `GRADE_DISCOUNTS` includes `florist_a: 0`, `florist_b: 0.08`, `florist_c: 0.22`, `cull: 0.65` (one canonical object re-exported by `market-sale-paths.ts`) | `grade-discounts.ts#GRADE_DISCOUNTS` (15-66); `market-sale-paths.ts#GRADE_DISCOUNTS` (408) | source-verified |
| Price | `settledLotPriceCents` applies the grade haircut to the engine quote per unit, with `lotQualityPricingInputs` from persisted evidence | `market-sale-paths.ts#settledLotPriceCents` (645) | source-verified |
| Florist outlet | `settleFloristDemand` reads `persistedFlowerSaleGrade` (worst of stamped label and decayed snapshot), forces `cull` when `flowerLotHoldingFailed`, and prices each taken bunch through `settledLotPriceCents` | `flower-enterprise.ts` (526-590) | source-verified |
| Direct outlet | `sell_direct` gates each flower lot via `flowerLotCoolingGate` and prices through the same grade path; `flower_cull` channel accepts cull only | `market-channels.ts` (700-860), `markets.json` channel row | source-verified |
| Specialty outlet | `settle_specialty_contract` refuses without a serviceable cooler (`COOLING_REQUIRED`) | `markets-specialty.ts` (1026-1035) | source-verified |
| Caller overrides | `sell_direct`/`settle_florist_demand` ignore caller grade/price keys (`ignoredArgs`) | `flower-enterprise.ts`; `market-channels.ts` | source-verified |
| Cull cannot mint | cull settles only through `flower_cull` at −60 %; `QUALITY_REFUSED` when no saleable grade remains; disposal costs 25 c/bunch | `flower-enterprise.ts` (547-552), `disposeFlowerLot` (695) | source-verified |
| Decay reaches cash | grade written on the lot at Night is the value `persistedFlowerSaleGrade` reads at sale | `flower-quality.ts#persistedFlowerSaleGrade` (340) | source-verified |

## Trace

- **Exposed:** `settle_florist_demand`, `sell_direct` (`florist_direct`, `flower_cull`), `settle_specialty_contract`.
- **Reachable:** only lots with `storageStructureId` on a serviceable cooler pass; cull inventory has the `flower_cull` / disposal exit.
- **Executed:** all three outlets recompute `persistedFlowerSaleGrade` from the lot; no caller label is read.
- **Effective:** a downgraded lot pays visibly less (`0.92`, `0.78`, `0.35` of the reference price) and a cull lot cannot settle at florist premium.
- **Observable:** the settlement payload reports bunch counts and revenue; `flowerEnterpriseBudget` books the ledger revenue.
- **Settled:** cash plus `crop_sales` credit in one `postLedgerEntry`; `settleFloristDemand` writes a `FLOWER_SETTLEMENT` notice keyed per day.
- **Repeatable:** `ALREADY_SETTLED` guard on the same day; `flowerDemandHeadroom` caps daily bunches.

## Gaps

- None in this stage. Pricing hooks are shared and the grade ladder is monotonic.
