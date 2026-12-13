# Verification - 24 welfare premium

## Method

Source-only audit. No app run, no dispatcher probe, no model provider, no full test suite or check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed".

## Sources read

- `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md` (Animal care), `README.md`.
- `src/farmbench/engine/livestock-welfare.ts`, `livestock-processing.ts`, `livestock-constants.ts`, `livestock-health.ts`, `care.ts`, `livestock-value.ts`, `observe.ts`, `observe-alerts.ts`, `certifications.ts`, `routine-husbandry.ts`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `registry-livestock-depth.ts`, `registry-livestock.ts`, `src/farmbench/tools/registry/animal-care.ts`, `markets.ts`, `market-channels.ts`, `labor.ts`.

## Checks that passed (source trace)

- `welfarePremiumMultiplier` has live settlement callers in product sales and processor payouts (stage 3).
- `WELFARE_MINIMUM_STANDARD` is enforced at processor delivery, acceptance, transport, broiler grade and certification (stage 5).
- `processorDeliveryAcceptance` both rejects and reprices; `sellLivestockProduct` rejects caller price arguments (stages 6-7).
- Care tasks mutate the welfare components they claim to (stage 2).

## Checks that failed

- Published 8% premium unreachable; 65 boundary pays zero (M1).
- Welfare priced at sale time for non-meat products (M2).
- Near-flat sub-floor penalty vs processor rejection (M3).

## Environment limitations

- No runtime probe: fixed-seed welfare values and dollars were not measured.
- `lat search` returned no results; sections were found by reading `lat.md/` and source directly.

No workspace I/O errors were encountered on the paths read.
