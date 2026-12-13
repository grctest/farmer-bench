# Verification - 23 certification premium

## Method

Source-only audit. No app run, no dispatcher probe, no model provider, no full test suite or check chain (batch rules). Every claim is a file/symbol trace; runtime behaviour is "not re-probed".

## Sources read

- `lat.md/compliance-trade.md` (Certifications, Finance/certification authority), `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, `README.md`.
- `src/farmbench/engine/certifications.ts`, `finance/lending-night.ts`, `observe.ts`, `observe-views.ts`, `catalog/data/certifications/certifications.json`, `tools/registry/certification.ts`, `tools/registry/compliance.ts`, `tools/registry/markets.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/logistics.ts`, `tools/registry/quotes.ts`, `tools/livestock/registry-livestock-sales.ts`.

## Checks that passed (source trace)

- `certificationPremiumPct` is called only from `resolveCertificationSale`, which is wired to six public sale paths and multiplies the settled price (stages 4-5).
- A failed audit suspends the claim, posts a fine and zeroes the premium; a suspended claim is excluded from channels with `CERTIFICATION_REQUIRED` (stages 6-7).
- Transitional organic is a zero-transition, reachable-in-one-season profile and is honored at settlement (stage 3).

## Checks that failed

- Proration uses acres / sale units (H1).
- Audit state discarded on a refused `sell_spot` (M1).
- Skipped audit stamped as failed (M2).

## Environment limitations

- No runtime probe: `--seed 1` audit outcomes and premium dollars were not measured.
- `lat search` returned no results in this environment; sections were located by reading `lat.md/` and source directly.

No workspace I/O errors were encountered on the paths read.
