# Stage 4 - single accessor

Scenario: find a second standing read that bypasses `buyerStanding` or a
non-neutral compliance weight.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/scoring.md#Settlement trust boundaries` - `getBuyerStanding` is the
  single counterparty-standing accessor.
- `lat.md/community-welfare.md#Counterparty reputation`.

## Source chain

- `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts:104`) is the one
  snapshot: score, band, `priceMultiplier`, `termsMultiplier`,
  `deliveryMissPenaltyCents`, blacklist cause.
- `buyerStandingKey` (line 33) and `resolveBuyerStandingKey` (line 39) fold the
  catalog's named elevator-staff contact and processor alias into one key.
- `regulatorComplianceFactor` (lines 86-95) applies
  `REGULATOR_COMPLIANCE_WEIGHT = 0.25`: at neutral regulator score 50 the
  `reputationPriceMultiplier` is exactly 1, so the factor is exactly 1.
- Sale writers use `recordBuyerSale` (lines 179-185), which keys through
  `buyerStandingKey`, so reads and writes share one authority.
- The only raw reads are inside `buyer-standing.ts` itself and the apiary buyer
  band helpers (`apiary-quality.ts:497`), which read a persisted apiary
  standing record rather than inventing a score.

## Observed outcome (from source)

- Two callers addressing the same counterparty by contact id and by canonical
  id resolve to the same standing.
- Neutral state yields multiplier 1 and penalty 0.

## Classification

**Held.**
