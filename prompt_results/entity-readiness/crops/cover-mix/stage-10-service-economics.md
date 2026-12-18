# Stage 10 — Sale economics by quality grade (service credit, not a sale)

**Result: partially functional** (the service credit has live cash/NAV producers
and the grain sale outlets refuse a null-price lot, but the interseed path and the
forage outlet break the "one economy, no sale" rule).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| `settledLotPriceCents` refuses null base price / non-positive quote | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (lines 605–623) | source-verified |
| `lotQualityPricingInputs` sets settlement `cropId = lot.productId` and does not pass `basePriceCentsPerUnit` | `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs` (line 205) | source-verified |
| `GRADE_DISCOUNTS` covers emitted grades; `cropQualityRefusal` has no cover_mix rule | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` (line 2309) | source-verified |
| `buildSettlementTicket` is generic arithmetic (no crop guard) | `src/farmbench/engine/elevator.ts#buildSettlementTicket` (line 922) | source-verified |
| 5,000¢/ac credit posted once per field-year to cash/other_income | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (lines 1524–1570) | source-verified |
| Scoring sums service postings by unique memo | `src/farmbench/engine/scoring.ts#soilServiceCreditCents`, `#scoreFarmRun` (lines 1349, 1365) | source-verified |
| `CONTRACT_FALLBACK_FACTOR` set excludes cover_mix | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#CONTRACT_FALLBACK_FACTOR` (0.8) | source-verified |
| `sell_forage` pays catalog hay price for a hay lot | `src/farmbench/tools/registry/markets.ts#sell_forage` (lines 796–884) | source-verified |

## Complete trace

- **Exposed/Reachable:** `sell_spot`/elevator tools cannot receive a cover_mix lot
  because `harvestToInventory` refuses it. `sell_forage` is a separate outlet that
  accepts any `hay`/`silage` lot; a cover-mix bale qualifies (stage 9).
- **Executed/settled:** whole-field termination posts one
  `SOIL_SERVICE_CREDIT_MEMO: <field> year <year>` entry (cash debit / `other_income`
  credit), increments cash by `5,000 × acres` and stamps
  `serviceCreditPostedYearIndex`. Scoring dedupes by memo and adds
  `serviceCreditCents` as a steward signal; cash is already in NAV. Replay cannot
  mint a second credit.
- **Effective:** the N credit (+2% rotation quality, −0.05 weed pressure) reaches
  the following crop through field history; no sale revenue exists on the
  sanctioned path.
- **Every-outlet gate fails:** `sell_forage` calls `settledLotPriceCents` with a
  positive `marketPriceCentsPerUnit` from the hay catalog and **no**
  `basePriceCentsPerUnit`, while `lotQualityPricingInputs` supplies `cropId: 'hay'`.
  The null-price refusal at lines 605–623 therefore never fires for a baled cover
  mix, `cropQualityRefusal` has no cover rule, `buildSettlementTicket` has no crop
  identity, and `sellSpotLot` posts cash. This is CM-01.
- **Recoverable:** `sell_forage` refuses wet bales and lots under lien/contract
  review, but none of those gates is a no-sale gate for cover crops.

## Findings

- **CM-01 (Critical):** no-sale rule is not enforced at the `sell_forage` outlet.
- **CM-02 (High):** the interseed termination never posts the service credit, so
  the advertised economic loop is unavailable on the persona's path.
- **CM-09 (Medium):** zoned-only cover termination also omits the service credit.
- **CM-08 (Low):** the 5,000¢/ac credit is a flat catalog constant independent of
  measured biomass (`applyCoverTermination` scales N but not the service credit).
  This is a documented design choice, not a defect; disclose it in
  `get_crop_guide` alongside the provisional provenance.
- No caller price override survives on the grain outlets (`settledLotPriceCents`
  resolved: see "Resolved since prior audit" in `verification.md`).
