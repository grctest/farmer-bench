# Stage 6 - Residue test

Invoke `residueTestOutcome` through the public sale surface; does a failure reject
or reprice the lot?

## Trace

`residueTestOutcome` (`src/farmbench/engine/food-safety.ts:198`) is exposed two ways:

1. **As a paid lab tool** in `tools/registry/food-safety-residue-lab.ts:128`
   (fee `RESIDUE_TEST_FEE_CENTS` 1,500, `food-safety.ts:186`), persisting the
   result with `withPersistedResidueResults` (`:146`).
2. **Inside sale handlers**: crops via `markets.ts:963` and livestock via
   `residueTestAcrossLots` (`registry-livestock-sales.ts:692`, aggregate helper
   `food-safety.ts:299`).

A failure:

- rejects the sale (`markets.ts` residue gate; livestock returns a rejection
  before cash, `registry-livestock-sales.ts:710-739`),
- posts one once-only fine of `RESIDUE_TEST_FINE_CENTS` 30,000
  (`food-safety.ts:178`; livestock `:718-739`),
- records a violation (`:722`),
- lowers buyer standing context (`:715-717`).

Note: `residueTestRequired` covers the livestock/finished-goods product set plus
`processed_*` (`food-safety.ts:47-51`), not grain. A grain lot is therefore not
residue-tested; its PHI exposure is priced by the sample grade (stage 2).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Lab tool | exposed with 1,500c fee | food-safety-residue-lab.ts:128; food-safety.ts:186 | source-verified |
| Crop sale gate | `residueTestAcrossLots` | markets.ts:963 | source-verified |
| Livestock gate | reject + fine | registry-livestock-sales.ts:689-739 | source-verified |
| Fine | 30,000 cents | food-safety.ts:178 | source-verified |
| Persisted result | replay-stable | food-safety.ts:353-371 | source-verified |
| Grain tested? | no (not in set) | food-safety.ts:47-51 | source-verified |

## Assessment

Exposed and effective for tested products; grain is out of the tested set by
design.
