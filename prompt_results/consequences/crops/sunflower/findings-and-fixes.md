# Findings and fixes — sunflower

## Resolved since prior audit

No prior `prompt_results/` for sunflower were found; nothing to reconcile.

## Findings

### U1 — Catalog water peak is `seed fill` but the Ky sensitive stage is `flowering` (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/yield.ts:203` (`sunflower: { overall: 0.85, flowering: 1.15 }`),
  `yield.ts:266` (only `flowering` maps to `flowering`), catalog
  `src/farmbench/catalog/data/crops/sunflower.json:70` (`water_sensitivity_peak: "seed fill"`).
- Why it matters: the catalog advertises seed fill as the drought-sensitive peak, but seed-fill
  drought falls back to the shallower 0.85 overall band while flowering receives the harsher 1.15.
  This under-prices the documented peak and over-prices flowering relative to the catalog.
- Fix: add a `seed fill` key to the sunflower Ky entry and map the machine `grain_fill` stage to it,
  or correct the catalog peak to `flowering` with provenance.
- Positive regression: withhold water at grain fill, assert Ky is 1.15 (not 0.85).
- Negative regression: withhold water at vegetative stage, assert Ky stays 0.85.

### U2 — Pound lots flow through bushel-named settlement parameters (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/elevator.ts:916` (`quantityBu`, `priceCentsPerBu`),
  `elevator.ts:1034` (`settlementTicketForLot` passes lot quantity unchanged).
- Why it matters: for sunflower the quantity is pounds and the price is cents/lb. The product is
  correct, but the names and the `assertNonNegative(input.quantityBu)` contract invite a future
  lb→bu conversion that would misprice the lot by the 28–32 lb/bu test weight.
- Fix: rename to `quantityUnits`/`priceCentsPerUnit` or add an explicit unit discriminant.
- Positive regression: settle a 2,200 lb lot at 25¢/lb and assert net equals the pound product.
- Negative regression: assert no code multiplies by a test weight on this path.

### U3 — Duplicate pollination entry points (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/bees.ts:616` (`pollinationSensitivityForEffect`, advisory) versus
  `bees.ts:655` (`pollinationSensitivity`, live).
- Why it matters: the advisory mapping is documented as not a second multiplier, but two exported
  sensitivity functions are easy to confuse.
- Fix: remove or clearly namespace the advisory function.
- Positive regression: live path uses `pollinationFactor` only.
- Negative regression: applying both sensitivities double-counts and fails a yield band test.
