# Stage 11 - Byproducts and hive value

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Residual asset | hive value 25,000c recorded at establishment; colony records carry population/health/mite | source-verified |
| Splits | `splitGate` prevents splitting an unready colony; a split creates a new colony record with its own state (monotonic ids) | source-verified |
| No fabricated manure | no manure stream is written for bees; `NON_ANIMAL_LIVESTOCK_PRODUCTS` exempts honey from head-based mapping | source-verified |
| Invariants | `assertStateInvariants` includes apiary value/ids (scoring sums colony `valueCents`) | source-verified |

## Findings

None new.
