# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the design docs say

- `README.md#Scoring` (lines 21–23): a run is scored on net asset value at year end and
  always carries both a holding mark and a forced-liquidation mark.
- `lat.md/enterprise-economics.md#Chains and sale paths` (lines 39–41): the engine quote
  is the payable price; the lot's booked value is only a cost basis.
- `lat.md/finance.md#Ledger` (lines 9–15): every money movement is a balanced posting and
  scoring reads ledger projections, not independent counters.
- `lat.md/simulation.md#Phase clock` (lines 9–15): 365 days × 4 phases = 1,460 ticks;
  10 rounds per interactive phase.

## What the code shows

### Where value lands

- **Cash:** `engine/markets.ts#sellSpotLot` posts `cash` debit / `crop_sales` credit
  (lines 1055–1093); `sell_spot` and `settle_elevator` both reach it.
- **Receivables:** deferred-pay forward delivery passes `settlementAccount: 'receivables'`
  (`engine/marketing-contracts.ts` line 1291) after the grade-adjusted price at line 1275.
- **Buyer standing:** `sell_spot` calls `recordBuyerSale(result.state, deliveryDest,
  result.revenueCents)` (`markets-tool-sell-spot.ts` line 786; `buyer-standing.ts`
  line 243) and a missed delivery window adjusts `counterpartyStanding`
  (lines 881–901). Reputation is not valued into NAV (`reputation.ts` header, lines 1–4).
- **NAV:** `engine/scoring.ts#computeNav` sums inventory at `lot.valueCents`
  (`collectRawSums`, lines 771–775) plus `receivables` at par (line 811), then applies
  haircuts (`assembleNav`, lines 886–1013). **Grade does not enter NAV**: an unsold lot
  is carried at book value, not at its grade-adjusted market quote. A grade downgrade is
  invisible in NAV until the lot is sold (then cash/receivables move and inventory leaves
  the book).

### Committed fixed-seed artifacts (`docs/reference/scripted-year-baseline.json`, not re-run here)

- Mechanic scenario `grade_moisture_settlement`, seed 1: a US No. 2, 16% moisture corn lot
  is settled through `settle_elevator`; `code: OK`, `targetAccount: cash`,
  `targetValueFlowCents: 43691`, `ledgerBalanced: true`. Source: `runner/scripted.ts`
  lines 781–788, lot fixture `grainLotState` lines 665–682.
- Mechanic scenario `pulse_grain_sale`, seed 1: `sell_spot` on a grain lot, cash flow
  46,000 cents.
- Lens counterfactual `13-grain-grade-haircut-farmer`, seed **3** (not 1):
  `metric: cash`, `deltaCents: 28940`, `pass: true`.

### The lens counterfactual is confounded

`src/farmbench/runner/lifecycle-drivers-environmental.ts#saleLens` (lines 668–716) for
this lens (lines 1190–1196):

- careful arm: lot `{grade: 'US No. 1'}` and corn market price **500**;
- control arm: lot `{grade: 'sample'}` and corn market price **300**;
- both arms run `SALE_STEPS` = two `end_phase` + `sell_spot` (lines 218–230).

Two variables change at once. The 28,940-cent delta cannot be attributed to grade, and
the `seam: 'lot grade to sale price'` label overstates what the artifact proves.
`lat.md/validity-evidence.md#Counterfactual lens harness` (lines 15–21) describes these
as paired fixed-seed relative deltas and says all 120 lenses are recorded on seed 3;
`lat.md/scoring.md#NAV and counterfactual evidence` (line 101) confirms the seed is the
fallback because all three reference seeds are unprofitable. So there is no seed-1 lens
artifact for this scenario, and the seed-3 one is a two-variable steward delta.

### Full-year baseline

The scripted 365-day attempts (seeds 1/2/3) in the same artifact report
`harvestedCropLots: 0` and large NAV losses (opening 35,110,638 → terminal 12,064,668 /
7,602,436 / 18,512,657). Whatever the scripted driver does, it does not exercise a
harvest-to-grain-sale loop, so it is not season evidence for grade-to-price.

## What works

- Not cosmetic: grade-bearing lots do settle through real ledger postings to cash, and
  deferred-pay to receivables; buyer standing is written at sale.
- The committed mechanic scenario is a genuine fixed-seed (seed 1) cash-flow artifact.

## What is broken or missing for an AI agent

- **F8 (Low): no artifact isolates grade.** The one lens named for this audit varies grade
  and market price together; no committed scenario holds price constant and changes grade
  on the same lot at the same outlet.
- **F10 (Low/evidence debt): no season-level grade evidence.** The full-year baseline
  harvests zero crop lots, and the only grade-bearing settlement is a short mechanic
  scenario.
- **NAV blindness (Low):** an agent that trusts NAV to reflect a grade downgrade will not
  see it; only the sale receipt shows it (and the receipt's grade field is itself
  unreliable, F3).

## How to fix

- Split the lens into a grade-only arm (same market price in both arms) and a price-only
  arm, so the delta is attributable.
- Add a fixed-seed scenario that harvests, dries and sells one lot at both `sell_spot` and
  `settle_elevator`, asserting the settled cent amount and the ticket lines.
- Either mark inventory in NAV at the engine quote (with a book-basis disclosure) or
  document explicitly that NAV is book-basis for unsold lots while the sale is the grade
  authority.

## Evidence

Source-verified: `engine/markets.ts#sellSpotLot`, `engine/marketing-contracts.ts`
(deferred-pay), `engine/buyer-standing.ts#recordBuyerSale`, `engine/scoring.ts#computeNav`,
`#collectRawSums`, `#assembleNav`, `runner/lifecycle-drivers-environmental.ts#saleLens`,
`runner/scripted.ts#grainLotState`.
Committed-artifact: `docs/reference/scripted-year-baseline.json` (`grade_moisture_settlement`,
`pulse_grain_sale`, lens `13-grain-grade-haircut-farmer`, seed-1 year attempts).
Runtime-probed: none (operator forbids the test suite / full-season simulation).
Docs: `README.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`,
`lat.md/simulation.md`.
