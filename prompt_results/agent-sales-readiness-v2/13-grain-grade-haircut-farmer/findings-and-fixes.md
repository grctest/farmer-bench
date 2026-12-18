# Findings and fixes

Severity: **High** = blocks a season or mints value; **Medium** = reachable but wrong,
misleading or unobservable in a way that changes decisions; **Low** = attribution,
evidence or API debt.

Labels: **source** = file/symbol with live-caller chain; **probe** = `bun -e` against the
real engine modules (no test runner); **artifact** = committed reference artifact, not
re-run here.

---

## F1 (Medium) — `settle_elevator` applies buyer reputation twice to one price

- **Where:** `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`):
  `settledLotPriceCents({ ..., counterpartyScore: buyerScore })` at lines 1757–1794
  (inside `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `applyCounterpartyTerms` lines 624–638 → `reputationPriceMultiplier`), then
  `applyReputationTermsToSettlement(price, buyerScore)` at line 1811
  (`src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`, lines 1307–1318 →
  `reputationTermsMultiplier`).
- **Live-caller chain:** `sell_spot` → `getBuyerStanding` once (`markets-tool-sell-spot.ts`
  lines 325, 458–463) vs `settle_elevator` → `settledLotPriceCents` (price multiplier) →
  `applyReputationTermsToSettlement` (terms multiplier) → `sellSpotLot` → cash.
- **Probe:** for a US No. 2 lot at 500 c/bu (no book-value cap), `reputationPriceMultiplier(100)
  = 1.05` and `reputationTermsMultiplier(100) = 1.1`, so `settle_elevator` multiplies one
  price by **1.155** (490 × 1.05 × 1.1 = 567 c/bu) while `sell_spot` applies only 1.05
  (515 c/bu; with a book value equal to market the cap lowers it to 500). At score 0:
  419 c/bu at `settle_elevator` vs 466 at `sell_spot`. At score 50 both agree exactly.
- **Also:** `src/farmbench/engine/elevator.ts#elevatorSettlementWithReputation` (line
  1321), the guarded once-only helper, has **no caller** (source grep), and
  `lat.md/finance.md#Idempotent settlement and observation parity` (line 95) states
  reputation applies once per ticket.
- **Fix:** remove the `applyReputationTermsToSettlement` call after the settled price, or
  remove `counterpartyScore` from the `settledLotPriceCents` input and apply the single
  multiplier through `buildSettlementTicket({ reputationPriceMultiplier })` /
  `elevatorSettlementWithReputation`. Add an equality check that the same lot at the same
  standing pays the same per-unit price at `sell_spot` and `settle_elevator`.

## F2 (Medium) — The settlement ticket's `grade_discount` line is a residual, not the grade haircut

- **Where:** `src/farmbench/tools/registry/logistics.ts` lines 1895–1913 and 1990–2002:
  `canonicalGradeHaircutCents = gradeDiscountFromPriceCents(...)` (display only),
  `gradeHaircutCents = max(0, ticketGross − ticketShrink − paid × priceBeforeCertification)`
  (the ticket line), `buildSettlementTicket` in `src/farmbench/engine/elevator.ts`
  (line 922), reconciled by `#settlementCashReconciliation` (line 1197).
- **Live-caller chain:** `settle_elevator` → `settledLotPriceCents` (grade + reputation) →
  `applyReputationTermsToSettlement` → residual → `buildSettlementTicket` → data
  `canonicalGradeHaircutCents` (line 2121) and `settlementTicket` (line 2160).
- **Probe (1,000 bu, US No. 2, 500 c/bu):** at score 50 the ticket line is 10,000 c,
  equal to the canonical haircut; at score 0 it is 81,000 c (8× the grade haircut); at
  score 75/100 it is 0 c even though the 2% grade haircut was applied.
- **Fix:** compute the ticket's grade line from `gradeDiscountFromPriceCents` (or
  `ticketGradeDiscountCents`, currently uncalled) and print the reputation effect as its
  own `reputation_adjustment` line (already supported by `buildSettlementTicket`). Assert
  `ticket.lines.grade_discount === canonicalGradeHaircutCents` at neutral standing.

## F3 (Medium) — `sell_spot` reports a grade that may not be the grade that priced the sale

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` line 628
  `spotGrade = settlementGradeCapForLot(...)`, line 920 `grade: spotGrade`; the pricing
  grade is resolved again inside `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
  (bruise/germination/DON/severe moisture, lines 483–522; `cropQualityRefusal`, 526–551).
  `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` (line 2693) has no
  bruise/germination/refusal/co-storage inputs. `src/farmbench/engine/drying.ts#effectiveGradeForLot`
  (line 1382) is the third resolution seam, used by `settle_elevator`.
- **Live-caller chain:** `sell_spot` → `settledLotPriceCents` → `sellSpotLot`
  (`engine/markets.ts` line 932) vs `sell_spot` result `grade` field; `get_spot_quote`
  returns the resolved `pricing.grade`.
- **Fix:** return `grade: settledPricing.grade` from `sell_spot` and include
  `gradeAdjustedMarketPriceCents`, `settledValueCentsPerUnit` and `pricingSource`. Add a
  unit test that a bruised US No. 1 lot reports `sample` in both `get_spot_quote` and
  `sell_spot`.

## F4 (Medium) — Book value caps the payable price, so some grade changes never reach cash

- **Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` lines
  694–708 (`Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`), fed by
  harvest book value at `src/farmbench/engine/crop-completion-harvest.ts` lines
  1367–1379 and 1465–1469.
- **Live-caller chain:** harvest → lot `valueCents` → `sell_spot`/`settle_elevator` →
  `settledLotPriceCents` → `sellSpotLot` → cash.
- **Probe:** book 480 c/bu, market 500 c/bu: US No. 1 and US No. 2 both pay 480;
  sample pays 425. `lat.md/crops.md` line 213 says a grade downgrade always cuts payable
  cash; that is false while the grade-adjusted quote stays above book.
- **Zoned lots are tighter still:** `src/farmbench/engine/crop-zones.ts` lines 1384–1390
  already bake `(1 − dockRate)` into the minted lot's `valueCentsPerUnit`, so for a zoned
  lot the grade haircut is in the book value as well as the sale quote, and a later
  regrade up is capped at the pre-regrade, already-docked book value (it cannot pay
  while the market quote is at or above the harvest-time reference).
- **Fix:** publish `payableBasis: 'book' | 'grade'` with both numbers in the sale result
  and observation; reconcile the doc claim to the code (or make grade the floor and book
  accounting-only for finished grain).

## F5 (Low) — The two grade helpers disagree by rounding

- **Where:** `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` (lines
  397–405, rounds per unit) vs `#gradeDiscountFromPriceCents` (lines 384–390, rounds the
  total).
- **Live-caller chain:** the per-unit form settles cash via `settledLotPriceCents`; the
  total form reaches only `settle_elevator`'s `canonicalGradeHaircutCents` display.
- **Probe:** 23 of 48 combinations over price {333, 500, 501, 777} × qty {1, 7, 13, 1000}
  × grade {US No. 2, sample, high moisture} diverge, e.g. 333 c × 1,000 bu US No. 2:
  326,000 vs 326,340 cents (+340), and 501 × 1,000 US No. 2: 491,000 vs 490,980 (−20).
- **Fix:** make `gradeDiscountFromPriceCents` delegate to
  `qty × qualityAdjustedPriceCents(price, grade)` or delete it from the payment-adjacent
  surface; add a property assertion for equality.

## F6 (Low) — `gradeDiscountCents` means a rate in one module and cents in another

- **Where:** `src/farmbench/engine/elevator.ts#gradeDiscountCents` (line 338, alias of
  `gradeDiscountTableCents`, returns a 0..1 rate) vs
  `src/farmbench/engine/market-sale-paths.ts#gradeDiscountCents` (line 393, alias of
  `gradeDiscountFromPriceCents`, returns cents).
- **Live-caller chain:** `drying.ts#gradeValueRetention` (line 763) consumes the rate;
  public barrel `public/engine-markets.ts` line 39 re-exports the elevator alias.
- **Probe:** public barrel `gradeDiscountCents('US No. 2')` → `0.02`;
  `market-sale-paths.gradeDiscountCents('US No. 2', 500, 1000)` → `10000`.
- **Fix:** rename the elevator helper to `gradeDiscountRate` (and drop its `gradeDiscountCents`
  alias); keep one cents-named export.

## F7 (Low) — `GRADE_MULTIPLIERS` is a frozen derivative of an unfrozen table

- **Where:** `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS` (lines
  729–737, `Object.freeze`d once at module load) reads
  `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (line 15), a plain object.
- **Live-caller chain:** `#gradeMultiplier` (line 744) is used by livestock/wool/honey
  pricing (`tools/registry/animal-care.ts` line 658,
  `tools/livestock/registry-livestock-sales.ts` line 245, etc.).
- **Fix:** `Object.freeze(GRADE_DISCOUNTS)` at the source, or compute the multiplier
  lazily from the table.

## F8 (Low) — The committed lens counterfactual for this audit changes two variables

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#saleLens` (lines
  668–716) and the lens registration at lines 1190–1196: careful = grade US No. 1 +
  corn 500 c; control = grade `sample` + corn 300 c.
- **Artifact:** `docs/reference/scripted-year-baseline.json` lens
  `13-grain-grade-haircut-farmer`, seed 3, `metric: cash`, `deltaCents: 28940`.
  `lat.md/validity-evidence.md#Counterfactual lens harness` (lines 15–21) frames these as
  paired relative deltas, and `lat.md/scoring.md#NAV and counterfactual evidence` (line
  101) records that seed 3 is the fallback because all reference seeds are unprofitable.
- **Fix:** hold the market price constant across arms (or add separate grade-only and
  price-only arms) so the delta is attributable; add a seed-1 variant for the per-lens
  probe the audit prompts expect.

## F9 (Low) — No settlement ticket on the `sell_spot` path, and its price field is pre-grade

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` returns
  `priceCentsPerUnit: unitPrice` (line 914, pre-grade quote) and
  `effectivePriceCentsPerUnit` (line 917, settled). `buildSettlementTicket` is not called
  there (callers: `logistics.ts` lines 873 and 2001, `community.ts` lines 721 and 1091).
- **Fix:** emit line items (or a `settlementTicket`) from `sell_spot` using the same
  `SettlementTicketInput`, and rename the pre-grade field to `marketQuoteCentsPerUnit`.

## F10 (Low, evidence debt) — No artifact isolates a regrade-to-price change; NAV is book-basis

- **Where:** `docs/reference/scripted-year-baseline.json`: the only grade-bearing settlement
  is the `grade_moisture_settlement` mechanic scenario (seed 1, 43,691 c cash), the
  full-year attempts report `harvestedCropLots: 0`, and no scenario compares a dried lot
  to its undried twin. `src/farmbench/engine/scoring.ts#collectRawSums` (lines 771–775)
  carries inventory at `lot.valueCents`, so grade does not enter NAV before sale.
- **Fix:** add a fixed-seed scenario that harvests a wet lot, dries it and asserts both
  the higher engine quote and the settled cents at `sell_spot` (plus a book-capped twin);
  document that unsold inventory is carried at book, not at the grade quote.

---

## Non-findings (checked, no defect)

- `GRADE_DISCOUNTS` is one object forwarded everywhere (`grade-discounts.ts` line 84,
  `market-sale-paths.ts` line 367, `elevator.ts` line 319); rates cannot drift.
- `sell_spot` refuses caller price arguments (`CALLER_PRICING_IGNORED`) before any state
  change, and `sellSpotLot` refuses an unpriced crop (`UNPRICED_CROP`).
- The grade haircut is inside the price that settles to cash (`sell_spot`,
  `settle_elevator`) and receivables (deferred-pay forward delivery); the ledger is
  balanced and the lot is consumed once.
- `dry_batch` regrades `high moisture` through `grainGradeAfterDrying` and the new grade
  is what the sale re-reads.
- Harvest grade is formed from state-derived quality (worst-wins), not caller labels.
- `settle_elevator`'s ticket reconciles to posted cash or fails closed
  (`SETTLEMENT_RECONCILIATION_FAILED`).
