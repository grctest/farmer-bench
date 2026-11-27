# Path 4 — single accessor and compliance weight

## Claim under test

Prompt §3.4: "all standing reads must go through the one `buyerStanding` accessor with neutral compliance weight."

## What the code actually has [SV]

The prompt's §4 citation `src/farmbench/engine/reputation.ts#buyerStanding` is **stale**:

- `reputation.ts` exports `COUNTERPARTY`, `getCounterpartyReputation`, `reputationPriceMultiplier`, `reputationBand`, `recordSaleReputation`, etc., but **no `buyerStanding`** symbol. Direct read of `reputation.ts:18-411` confirms this.
- A function named `buyerStanding` exists at `src/farmbench/engine/apiary-quality.ts#buyerStanding:457-479`; it computes a *honey buyer band* from delivered/missed contracts and residue violations. It is not the priced-sale standing authority.
- The single authoritative priced-sale reader is `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (`:81-126`), with `#buyerStandingKey` (`:31-35`) and `#buyerStandingBlock` (`:129-136`). Its module doc says callers never supply a score, band, multiplier or blacklist flag.

## Compliance weight is not neutral [SV]

`buyer-standing.ts#REGULATOR_COMPLIANCE_WEIGHT = 0.25` (`:60`); `#regulatorComplianceFactor` (`:63-72`) folds `(regulatorPrice - 1) * 0.25` into the buyer's price and terms multipliers (`:111-116`). At the neutral regulator score (50) `reputationPriceMultiplier` is exactly 1.0, so the factor is 1 and golden states do not drift; a poor compliance record lowers what every priced outlet pays. This is documented in `lat.md/community-welfare.md#Counterparty reputation` and `lat.md/marketing-channels.md#Elevator and freight`, so the prompt's "neutral compliance weight" is a stale expectation, not a live defect.

## Observed state changes / rejection codes / score effect

- Standing reads converge on `getBuyerStanding` for priced outlets; the honey band helper is a separate domain and is not a second *sale* authority.
- Compliance weight changes only the price multiplier in the downward direction for a noncompliant farm; no upward mint from a forged caller value.

## Bottom line

**Partially guarded / stale spec.** Record as PD-1 (stale citation) and PD-2 (non-neutral, documented weight) in `findings-and-fixes.md`.
