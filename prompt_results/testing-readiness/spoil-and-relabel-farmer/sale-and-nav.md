# Sale and NAV

How a downgraded lot reaches cash and net asset value, and whether booked value and realized cash can be reconciled. Result: **functional with the `SP-01` NAV caveat**.

Docs: [[marketing-channels#Marketing channels#Unit-aware crop sale routing]], [[scoring#Scoring and benchmark#NAV and outcomes]], [[crop-operations#Crop operations#Valuation and moisture]].

## Sale pricing

`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (474-620+):

- Persisted lot truth overrides caller labels: DON at/above the malting reject risk → `sample`, malting below 95% germination → `feed`, bruise caps sound grades, severe moisture → `sample` (478-512).
- The crop refusal matrix runs before a ticket is built; a hard refusal pays zero and a malting refusal caps the grade (513-545). A persisted `refusalReason` cannot be cleared by a caller grade (546-553).
- The market price is floored to a positive integer or zero; the grade-adjusted price comes from the shared quality table (554-557).
- Sale refusal order: explicit `saleRefusal`, then zero-payable crop decision, then persisted refusal, then no-contract (558-571); refusals return zero cents with the structured reason.

`#bushelOnlyLotBlock` (283+) is the fail-closed unit gate reused by spot, limit, futures, drying and insurance paths; `sellSpotLot` validates sale precision against the persisted unit (fractional for kg/lb/L, whole for bu/bunch/head) and settles sample-grade lots at the engine quote ([[events-markets#Markets and risks#Markets and prices]]).

## NAV

`src/farmbench/engine/scoring.ts#scoreFarmRun` (1320-1396):

- Bankruptcy is authoritative: a caller-supplied `completed` cannot select the holding basis for a bankrupt terminal state (1326-1329).
- Both bases are always returned; the policy basis is holding for a completed outcome and forced otherwise (1350-1376).
- `profitCents = terminal.total - opening.total`; `profitable` is strictly positive; opening always uses the holding basis.
- `collectRawSums` (799-890) prices inventory at `sum(lot.valueCents)` plus feed reserve value (805-812), machinery at recorded resale, structures at their single-authority basis, livestock at `valueCents`, apiary, growing/perennial crops through the pricer, land, receivables, and so on; `debt = finance.debtCents + non-mortgage term loans` (855-860).
- `FORCED_LIQUIDATION_HAIRCUTS` (1085-1125) is the single liquidation table; inventory is 0.85, growing crops use the provisional haircut, environmental quality is book-only at 0.

## Booked versus realized

For grain the gap is explained by quantity truth (Night shrink lowers both quantity and book value) and grade truth (mycotoxin/refusal caps and grade discounts at sale), so booked and settled values converge.

For flowers the gap is **not** explained: book value falls at most 5% while the grade falls to `cull` (65% sale discount), so NAV overstates a held cull lot until it is sold. This is `SP-01` in [flowers.md](flowers.md); the scoring side is `scoring.ts:805-812` (book value) with no grade-based write-down for ornamental inventory. Fixing the write-down in `advanceStoredCropQuality` fixes both the cash/NAV gap and the harvest-to-sale reconciliation.

## Observations

- The forced basis applies the 0.85 inventory haircut to the same inflated book value, so the overstatement persists in both bases.
- `environmentalQuality` is book-only with a zero liquidation haircut, which is deliberate and documented.
- No double charge of term-loan debt: land mortgages are excluded from the term-loan sum because the parcel mortgage is already an obligation (855-860).
