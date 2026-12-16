# Stage 4 — Penalty band

**Question:** check that a score below 50 applies a real penalty at settlement,
not just a label.

## What the source shows

- `welfarePremiumMultiplier` below 50 returns a value in `[0.9, 1.0)`, i.e. a
  penalty of up to 10% (not a hard zero).
- It is applied to `settlementStageMultiplier` in the livestock product sale and
  to `priceMultiplier` at processor acceptance, so the penalty reduces posted
  cash.
- `welfareBand` labels the same score (`poor`/`cruel`), but the label is not the
  price driver.
- The processor additionally refuses a delivery below 50 (stage 5), so the
  penalty band is only fully reachable on non-processor live/cull outlets.

## Verdict

**Works.** The penalty is a real cash haircut, bounded at 10%. It is modest compared with the premium ceiling (8%) but is applied on the same curve.

## Evidence

Source-verified: `engine/livestock-welfare.ts#welfarePremiumMultiplier`,
`engine/livestock-processing.ts#processorDeliveryAcceptance`.
