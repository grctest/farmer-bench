# Stage 1 — Standing contract

Does `standingRating` compute a published advisor standing band from observable behavior?

## What works

- `src/farmbench/engine/advisories.ts#standingRating:36-49` computes `good`/`watch`/`poor` from `cashCents`, `debtCents` and `operatingLineCents` — all observable financial state. **[source-verified]**
- Live caller: `src/farmbench/tools/registry/observe.ts#get_standing:1330-1350` constructs the report from `state.finance.cashCents`, `debtCents`, `operatingLineCents` and publishes `standing.standing` plus reputation/community reports. **[source-verified]**

## What is broken / missing

- This is a *financial* standing derived from the farm's own balance sheet, not an advisor reputation earned through advice behaviour. The prompt's "advisor standing" premise does not match the symbol: no per-advisor scores are stored or updated. **[source-verified]**

## Fix

Either rename the band to `financialStanding` and scope docs accordingly, or add per-advisor standing scores and have `standingRating` accept an advisor id.
