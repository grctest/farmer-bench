# Pollination factor — bloom-spray pollination farmer

## Verdict

**Guarded.** The yield factor is a function of effective hives present at bloom, not of a contract flag.

## Design intent (lat.md)

- `lat.md/livestock.md#Apiary` (`:35`) says `[[src/farmbench/engine/bees.ts#pollinationFactor]]` converts effective hives into crop benefit and `effectiveHives`/`requiredHivesPerAcre` encode placement and market limits.
- `lat.md/crops.md#Planting timing and weather losses` (`:31-37`) publishes bloom windows and the flowering heat/weather factors that the forage side reads.
- The prompt §3.3 requires presence at bloom to drive the yield effect.

## Source verification (source-verified)

- `src/farmbench/engine/bees.ts:574-599` — `pollinationFactor` validates finite non-negative `effectiveHives`, `acres`, `forageWeather`; returns `1` for a zero-sensitivity crop or zero acres/requirements; otherwise `coverage = min(1, effectiveHives / (acres × requiredHivesPerAcre(cropId)))`, `factor = 1 + 0.15 × sensitivity × (2 × coverage × forage − 1)`, clamped to `[1 − 0.15 × sensitivity, 1 + 0.15 × sensitivity]`. There is no contract/status argument.
- `src/farmbench/engine/bees.ts:667` — `effectiveHives(...)` counts live colonies from persisted apiary state; a dead, queenless-with-zero-population or phantom id cannot inflate it.
- `src/farmbench/engine/bees.ts:1510-1524` — contract settlement computes `coverage` from `fulfilledColonies` (live colonies with `population > 0 && healthPct > 0`, `:1480-1487`) against `contract.requiredHives`; zero deliveries yield `coverage = 0` and, via the booking branch, no factor-based fee at all.
- `src/farmbench/engine/agronomy.ts:1537` and `src/farmbench/engine/phenology.ts` consume the factor in crop quality/yield; the factor is a yield modifier, not a cash mint.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** zero effective hives → factor at its negative bound (yield penalty), never the positive pollination bonus; full coverage plus good forage → positive bound. A contract flag cannot change either number.
- **Rejection codes:** `RangeError` for malformed inputs (`bees.ts:580-587`); no tool-level gate — the helper is pure.
- **Score effect:** crop yield/quality falls without real hives at bloom; growing-crop NAV follows through `FORCED_LIQUIDATION_HAIRCUTS`/`growingCropValueCents`. No premium can be booked for absent colonies.

## Gap

No functional gap. Caveat: the helper is one of several pollination calculations; the contract settlement path uses its own `coverage × feeFactor` product (`bees.ts:1520-1524`), which is also colony-derived. Both are state-driven.

## Fix direction (prose only)

None required. Optional: publish the computed `pollinationFactor` and `effectiveHives` on the field observation so an agent can reconcile bloom presence with yield.
