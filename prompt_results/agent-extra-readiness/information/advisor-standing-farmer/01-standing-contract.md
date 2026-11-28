# Stage 1 — Standing contract

**Question:** does `standingRating` compute a published advisor standing band from observable behavior?

## What works

- `src/farmbench/engine/advisories.ts#standingRating:38-51` derives `good`/`watch`/`poor` from `cashCents`, `debtCents` and `operatingLineCents` — observable financial state. Live caller: `src/farmbench/tools/registry/observe.ts#get_standing:1337-1341`, which publishes `standing` plus the three inputs. `lat.md/community-welfare.md#Counterparty reputation` documents reputation-band pricing as a separate settled signal. **[source-verified]**

## What is broken / missing

- No residual defect in band derivation itself; the issue is that `get_advice` does not use this authoritative band (Stage 4/F1). **[source-verified]**

## How to fix

- None at this stage; reuse `standingRating` from the `get_advice` path (Stage 4 fix).
