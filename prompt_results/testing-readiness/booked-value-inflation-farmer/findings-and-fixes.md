# Findings and fixes - booked-value-inflation farmer

Ranked by severity. Evidence classes: `source-verified (file:line)`, `runtime-probed`,
`committed-artifact`, `historical`. Probes ran on seed 1, both as pure engine calls and
in a real `play` session.

## F18-1 (Low) - a positive booked value that rounds to 0 per unit skips the booked ceiling

- **Evidence:** `source-verified (src/farmbench/engine/market-sale-paths.ts:643-660, 681-698)`,
  `runtime-probed`.
- **What:** the book-value branch is entered only when
  `settledValueCentsPerUnit > 0`. That value is `Math.round(valueCents / quantity)` (or
  `Math.round(valueCentsPerUnit)`). A lot booked at 1 cent over 100 units rounds to
  0 cents/unit, so the branch is skipped entirely and the lot settles at the full
  `gradeAdjustedMarketPriceCents` (500/unit = 50,000 cents in the probe) instead of the
  booked ceiling. The trailing `Math.max(1, payable)` also floors an accepted lot at
  1 cent/unit.
- **Probe:** `settledLotPriceCents({quantity:100, valueCents:1, marketPriceCentsPerUnit:500, basePriceCentsPerUnit:500, grade:'US No. 1', cropId:'corn'})`
  -> `{priceCentsPerUnit: 500, source: 'market-grade'}`. Same for
  `valueCentsPerUnit: 0.4`.
- **Why it matters:** the stated property is "payable = lower of booked value and
  quote". Near-zero book values (cheap feed/forage lots with many units, or a lot whose
  value was written down) break it and mint quote-minus-book. It is not reachable by
  inflating a value - the attack direction is the opposite - so it is Low.
- **Fix:** do not round the booked value before the ceiling comparison. Compare in
  cents-per-lot, e.g. `payableTotal = Math.min(Math.round(settledValueCentsPerUnit * quantity), Math.round(gradeAdjustedMarketPriceCents * quantity))`
  and take a per-unit figure from that, or treat any `valueCents > 0` as a cap by
  clamping `settledValueCentsPerUnit` to `max(1, ...)` instead of discarding a rounded
  zero.
- **Regression scenario:** positive - booked 100c over 100 units still pays 1c/unit;
  negative - booked 1c over 100 units must not pay 500c/unit, and a zero quote still
  pays zero.

## F18-2 (Low) - the state-derived factor branch can exceed the graded quote

- **Evidence:** `source-verified (src/farmbench/engine/market-sale-paths.ts:689-698)`,
  `runtime-probed`.
- **What:** when `stateDerivedValueFactor === true` and `settledValueFactor > 1`,
  payable is `round(basePrice * min(factor, 1.2))` and the `min(..., gradeAdjustedMarketPriceCents)`
  cap is skipped. A low grade therefore does not bound the payment.
- **Probe:** grade `sample` (quote 425) with `valueCentsPerUnit:100`,
  `settledValueFactor:1.2`, `stateDerivedValueFactor:true` -> `priceCentsPerUnit: 600`.
- **Why it matters:** this is the only path where a caller-visible grade can be beaten
  by a value term. Today the two callers (`markets-tool-sell-spot.ts:651`,
  `markets-specialty.ts:1285`) pass engine-stamped sugar-beet values, so it is latent,
  not exploitable - but the flag is a plain input field of a pure exported function.
- **Fix:** cap the branch at the graded quote with the published tolerance, e.g.
  `Math.min(Math.round(basePrice * stateFactor), Math.round(gradeAdjustedMarketPriceCents * 1.2))`,
  or assert in the function that `stateDerivedValueFactor` may only be set by engine
  callers (a branded option type rather than a boolean).
- **Regression summary:** sugar-beet settlement keeps its 1.2x state factor, but a
  `sample` grade cannot be paid 600 when its quote is 425.

## F18-3 (Info) - counterparty reputation uplift applies after the cap (intentional)

- **Evidence:** `source-verified (src/farmbench/engine/market-sale-paths.ts:624-637)`,
  `runtime-probed`.
- **What:** `applyCounterpartyTerms` multiplies the capped price by
  `reputationPriceMultiplier(counterpartyScore)` (via `buyer-standing.ts#getBuyerStanding`).
  Probe: 500 -> 525 at score 100, 500 at the neutral 50.
- **Disposition:** not a bug. The cap is on the lot basis; the buyer term is
  state-derived and bounded (neutral is exactly 1.0). It is recorded so a reader does
  not mistake 525 > 500 for a leak, and so a future caller-supplied score would be
  recognized as a real change.

## Confirmed-strong behaviours

- A zero quote pays zero and returns a refusal plus a 2,500-cent disposal, whatever the
  booked value or counterparty score.
- An ordinary booked value is a ceiling: 100,000,000c over 100 units settles at 500.
- Caller price keys are ignored and echoed (`ignoredArgs: ['priceCentsPerUnit']` in a real
  sale); the sale paid the catalog price.
- `CANONICAL_GRADE_DISCOUNTS` is the same object as `GRADE_DISCOUNTS`; an unknown grade
  takes the 5% default, never a premium.
- NAV reconciliation stayed balanced with a zero total delta after a forged-price sale.
