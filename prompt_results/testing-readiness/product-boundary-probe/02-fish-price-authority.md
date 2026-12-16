# Fish price authority

## What the design promises

- `lat.md/marketing-channels.md#Fish price catalog authority`: the fish price has one catalog-backed authority in a normal run; the engine fallback is used only when no valid provisional row resolves. The `fish-cents-per-lb` row is in `PROVISIONAL_REGISTER`, `REQUIRED_SOURCE_CONSTANT_IDS` and `CALIBRATION_BANDS` (min = max = 500, tolerance 15).

## What the code does (source-verified)

- `src/farmbench/catalog/provisional.ts` registers `fish-cents-per-lb` at value `'500'`, owner `animal-enterprises`, tolerance 15, unit `cents/lb`.
- `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` looks the row up by `constantId`, parses it, and accepts it only when finite and > 0; otherwise it returns `FISH_CENTS_PER_LB` (500) tagged `source: 'provisional'` with an explicit limitation string. In a normal run it returns `source: 'catalog'`.
- Pond harvest and sale value both read `fishProvisionalPrice()` (1347, 1594), so one authority prices every path.
- The calibration band pins the same 500 cents/lb, so a catalog edit outside the band fails calibration rather than silently repricing fish.

## Verdict

PASS WITH NOTE. The fallback is not silent - it is labelled and documented - but it is still a hard-coded engine number for a catalog-governed price. If the probe's standard is "refuse rather than default", change the fallback branch to return a refusal code (e.g. `SOURCE_UNAVAILABLE`) instead of 500.
