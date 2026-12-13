# Findings and fixes - booked-value inflation

Ranked by severity; source-confirmed, runtime not re-probed.
Summary: **1 medium-high, 1 medium, 2 low**.

---

## F1 - MEDIUM-HIGH - caller `contaminated:true` can raise the payable price

**Evidence.** `settle_specialty_contract` maps the persisted grade through
`contaminationDowngrade(gradeInput, input['contaminated'] === true)`
(`src/farmbench/tools/registry/markets-specialty.ts:1268-1271`;
`src/farmbench/engine/specialty-contracts.ts:221-226`). The `_downgraded` suffix
is not in `GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts:21-65`),
so `gradeDiscountRate` (`src/farmbench/engine/market-sale-paths.ts:380-382`)
returns `DEFAULT_GRADE_DISCOUNT` 0.05. For any grade discounted above 5%
(`cull` 65%, `processing` 60%, `rotted` 40%, `smoke_damaged` 35%,
`heat_damaged` 30%, `C` 28%, `sample` 15%, `feed` 12%, `B` 10%) the caller flag
*increases* the price. A caller-controlled flag is therefore an upgrade knob,
contradicting the "caller labels are ignored" contract.

**Fix.**
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`:
  do not feed a caller boolean into grade resolution. Either ignore
  `contaminated` (echo it in `ignoredArgs`) or derive contamination from
  persisted lot state (`refusalReason`, residue result, storage quality).
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`: if a downgraded
  label must remain priceable, resolve the base grade before lookup (strip
  `_downgraded`) and apply a strictly non-improving haircut, never the generic
  default.
- Add a unit check that `qualityAdjustedPriceCents(p, contaminationDowngrade(g, true)) <=
  qualityAdjustedPriceCents(p, g)` for every grade in the table.

**Positive scenario.** A sound `US No. 1` lot settles unchanged; a genuinely
contaminated lot shows a lower price than the same lot without contamination at
every grade.

**Negative scenario.** `settle_specialty_contract` on a `cull` lot with
`contaminated:true` must not pay more than the same lot without the flag.

---

## F2 - MEDIUM - elevator applies standing twice

**Evidence.** `settle_elevator`
(`src/farmbench/tools/registry/logistics.ts:1754-1808`) passes
`counterpartyScore: buyerScore` into `settledLotPriceCents`, which multiplies by
`reputationPriceMultiplier` (`src/farmbench/engine/market-sale-paths.ts:614-628`;
`src/farmbench/engine/reputation.ts:109-112`), then calls
`applyReputationTermsToSettlement(price, buyerScore)`
(`src/farmbench/engine/elevator.ts:1312-1323`) which multiplies by
`reputationTermsMultiplier` (`reputation.ts:115-117`). Spot applies one
multiplier; direct applies standing once and deliberately omits
`counterpartyScore` (`market-channels.ts:1216-1220`). The elevator's own
exactly-once helper documents that a second application is a bug
(`elevator.ts:1325-1351`), but the tool path bypasses it.

**Fix.** In `settle_elevator`, keep exactly one standing application: either pass
no `counterpartyScore` to `settledLotPriceCents` and use
`elevatorSettlementWithReputation`, or pass the score once and drop the later
`applyReputationTermsToSettlement`. Publish the chosen curve in the ticket.

**Positive scenario.** Neutral standing (50) prices identically at spot, direct
and elevator for the same lot/grade.

**Negative scenario.** Standing 100 must not exceed the single-multiplier ceiling
(1.05x) at the elevator when spot pays 1.05x.

---

## F3 - LOW - NAV trusts booked lot value uncapped

**Evidence.** `collectRawSums` sums `lot.valueCents` into NAV
(`src/farmbench/engine/scoring.ts:805-809`). The min(book, quote) cap exists only
in the sale path (`market-sale-paths.ts:674-700`). No invariant ties booked value
to an engine valuation, so a future lot writer accepting a caller mark would
inflate NAV even though sales stayed capped.

**Fix.** Add a NAV-side assertion or clamp in `scoring.ts` that each inventory
lot's booked value is non-negative and (optionally) disclosed against its market
valuation; keep the sale-path cap as the cash authority.

**Positive scenario.** State-derived lot values still score as today.

**Negative scenario.** A lot with an artificially raised `valueCents` is flagged
(or clamped) rather than silently raising NAV.

---

## F4 - LOW - finished flower goods skip the booked-value cap by design

**Evidence.** `sell_direct` omits `valueCents` for a finished flower good when a
florist grade is present (`market-channels.ts:1199-1210`), because the booked
value is below the register quote. This is intentional and documented, but it
means the book-vs-quote cap does not cover that outlet/lot combination.

**Fix.** No code change required; keep the comment and add a regression that a
caller `valueCents` still cannot re-enter this branch.

**Positive scenario.** Finished flower goods price from the persisted florist
grade.

**Negative scenario.** Supplying `valueCents` on the same sale must not change
the payable price.
