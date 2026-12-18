# Stage 5 — Settlement ticket

**Question:** trace `buildSettlementTicket` and `settledLotPriceCents`; is the haircut
applied to cash or receivables?

## What the design docs say

- `lat.md/marketing-channels.md#Elevator and freight` (line 77): the live elevator
  settlement path uses `elevator.ts#buildSettlementTicket`; `elevatorSettlementCents` is
  an advisory published calculator; the live grade discount is the rate-based
  `market-sale-paths.ts#gradeDiscountFromPriceCents` (the table helper in `elevator.ts`
  remains a legacy lookup, not the settlement path).
- `lat.md/finance.md#Final finance parity pass#Idempotent settlement and observation
  parity` (lines 89–95): `elevator.ts#applyReputationTermsToSettlement` applies reputation
  once per ticket, guarded by `reputationAlreadyApplied`, with caller multipliers
  rejected.
- `lat.md/enterprise-economics.md#Chains and sale paths` (lines 39–41): the engine's
  graded market quote is the authoritative payable price.

## What the code shows

### The two authorities

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 476) computes
  `gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(marketPrice, grade)` (line
  572), resolves quality overrides (DON, germination, bruise, severe moisture, lines
  483–522; crop refusal at 526–551), applies buyer standing and delivery-miss penalty
  (`applyCounterpartyTerms`, 624–638), and returns the payable per-unit price. When a lot
  value exists it pays the **lower** of book value per unit and the grade-adjusted quote
  (`Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`, line 698), except
  a state-derived factor above 1 (sugar beet) or a finished good priced at the register.
- `src/farmbench/engine/elevator.ts#buildSettlementTicket` (line 922) prints named lines
  (`moisture_shrink`, `drying_charge`, `grade_discount`, `cracked_grain_dockage`,
  `bin_mixing_dockage`, `mycotoxin_dockage`, `inspection_defect`, `queue_idle`,
  `handling_fee`, `freight`) and returns `grossCents`, `deductionsCents`,
  `netCents = max(0, gross + deductions)` (lines 941–1035).

### Where each is called

- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts`, tool at line 1406, order
  54, phase `M/A/E`):
  - `settledPricing = settledLotPriceCents({ ..., counterpartyScore: buyerScore })`
    (lines 1757–1794);
  - `price = applyReputationTermsToSettlement(settledPricing.priceCentsPerUnit,
    buyerScore)` (line 1811) — a **second** reputation multiplier;
  - `canonicalGradeHaircutCents = gradeDiscountFromPriceCents(effectiveGrade,
    marketPriceCents, paidQuantityBu)` (line 1895) — display only;
  - `gradeHaircutCents = max(0, ticketGross − ticketShrink − paid ×
    priceBeforeCertification)` (lines 1900–1913) is the value put in the ticket
    (`gradeDiscountCents`, line 1996);
  - `sellSpotLot(... price ...)` posts cash (line 1923);
  - `settlementTicket = buildSettlementTicket(...)` (line 2001) and
    `settlementCashReconciliation(ticket, cashPosted)` fails closed with
    `SETTLEMENT_RECONCILIATION_FAILED` unless the ticket net equals posted cash
    (lines 2007–2026; `elevator.ts#settlementCashReconciliation` line 1197).
  - `canonicalGradeHaircutCents` is returned at line 2121 but never asserted equal to the
    ticket line.
- `sell_spot`: never calls `buildSettlementTicket`. It settles through
  `settledLotPriceCents` → `sellSpotLot` (see stage 4). No line-item receipt is returned.
- Forward/deferred-pay delivery (`engine/marketing-contracts.ts` line 1275) calls
  `qualityAdjustedPriceCents` and passes the result to `sellSpotLot` with
  `settlementAccount: 'receivables'` for `deferred_pay` (line 1291). So the grade haircut
  reaches receivables there.
- Other ticket callers: `tools/registry/logistics.ts` haul-destination preview (line 873,
  no cash), `tools/registry/community.ts` lines 721 and 1091 (donation/grain delivery
  pricing).

### Helper probe (real modules, no test runner)

Lot: 1,000 bu, grade `US No. 2` (rate 0.02), market 500 c/bu, **no book-value cap**
(the cap can only lower the `sell_spot` side further, so it cannot narrow the gap);
`settledLotPriceCents` → 490 c/bu before reputation.

| buyer score | price × priceMult | after termsMult | ticket `grade_discount` | canonical haircut | ticket net / posted cash |
|---|---|---|---|---|---|
| 0 | 466 | 419 | 81,000 | 10,000 | 419,000 |
| 25 | 478 | 454 | 46,000 | 10,000 | 454,000 |
| 50 | 490 | 490 | 10,000 | 10,000 | 490,000 |
| 75 | 502 | 527 | 0 | 10,000 | 527,000 |
| 100 | 515 | 567 | 0 | 10,000 | 567,000 |

`reputationPriceMultiplier(100) = 1.05`, `reputationTermsMultiplier(100) = 1.1` (probe),
so `settle_elevator` multiplies by **1.155** in total (`490 × 1.05 × 1.1 = 567`) while
`sell_spot` applies only the price multiplier (1.05; its grade-adjusted quote at score 100
is 515, and the book-value cap can only lower that). At score 50 both outlets agree
exactly (490).

## What works

- The grade haircut is inside the price that settles at both outlets, and the elevator
  ticket reconciles to posted cash by construction (fail-closed otherwise).
- The haircut reaches **cash** at `sell_spot`/`settle_elevator` and **receivables** at
  deferred-pay forward delivery.
- Inventory is consumed once and the ledger is double-entry.

## What is broken or missing for an AI agent

- **F1 (Medium): reputation is applied twice at `settle_elevator`.** `settledLotPriceCents`
  already applies `reputationPriceMultiplier(score)` (line 698 via 624–638), then
  `applyReputationTermsToSettlement` applies `reputationTermsMultiplier(score)` (line
  1811). At score 100 the same lot pays 1.155× market vs 1.05× through `sell_spot`; at
  score 0, 0.855× vs 0.95×. The helper that would apply reputation once with a guard,
  `elevator.ts#elevatorSettlementWithReputation` (line 1321), has **no caller**.
- **F2 (Medium): the ticket `grade_discount` line is a residual, not the grade haircut.**
  It equals the canonical haircut only at neutral standing (probe: 10,000 at score 50),
  overstates it 8× at score 0 (81,000 vs 10,000), and vanishes at score ≥ 75 even though a
  2% grade haircut was applied. The receipt misattributes reputation to grade.
- **F9 (Low): `sell_spot` has no settlement ticket.** The stage's named receipt helper is
  not on the spot path, so the agent gets aggregate fields only (no shrink/drying/grade/
  friction lines).
- **Dead helpers (Low):** `elevator.ts#ticketGradeDiscountCents` (line 1179) has no
  caller, and `elevator.ts#elevatorSettlementWithReputation` (line 1321) has no caller.

## How to fix

- In `settle_elevator`, stop applying `applyReputationTermsToSettlement` to the price
  after `settledLotPriceCents`; if a terms effect on price is intended, remove
  `counterpartyScore` from the `settledLotPriceCents` input and pass the once-only
  multiplier through `buildSettlementTicket({ reputationPriceMultiplier })` (or use
  `elevatorSettlementWithReputation`).
- Assert `ticket.lines['grade_discount'] === canonicalGradeHaircutCents` when reputation
  is neutral, or print separate `grade_discount` and `reputation_adjustment` lines
  computed from their own factors (the ticket already supports a
  `reputation_adjustment` line).
- Call `ticketGradeDiscountCents(gross, shrink, discountedValue)` instead of the inline
  residual so the formula has one owner.
- Add ticket lines to the `sell_spot` result (or a `settlementTicket` field via
  `buildSettlementTicket` with the same inputs) so the spot outlet has a receipt.

## Evidence

Source-verified: `engine/market-sale-paths.ts#settledLotPriceCents`,
`engine/elevator.ts#buildSettlementTicket`, `#applyReputationTermsToSettlement`,
`#settlementCashReconciliation`, `#elevatorSettlementWithReputation`,
`#ticketGradeDiscountCents`, `tools/registry/logistics.ts` (`settle_elevator`),
`engine/marketing-contracts.ts` (deferred-pay delivery), `engine/markets.ts#sellSpotLot`.
Helper-probe: `bun -e` on real modules (ticket/reputation table above).
Docs: `lat.md/marketing-channels.md`, `lat.md/finance.md`,
`lat.md/enterprise-economics.md`.
