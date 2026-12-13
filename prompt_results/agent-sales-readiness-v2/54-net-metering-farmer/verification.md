# Verification - prompt 54

## Mode

Source-only audit under `_rerun/RULES.md`. No app, dispatcher probe, test suite, or model provider was run; runtime behavior is marked **not re-probed**. No source, tests, config or lat.md files were modified.

## Read

- `README.md`
- `lat.md/land-water.md` (Irrigation timing, Farm utilities), `lat.md/enterprise-economics.md` (energy enterprises, final energy settlement guards, energy lifecycle), `lat.md/catalog-domains.md`, `lat.md/machinery-labor.md` (export metering section)
- `src/farmbench/engine/power-system.ts` (full), `src/farmbench/engine/diversified-enterprises.ts` (energy sections), `src/farmbench/engine/water-rights.ts` (energy/irrigation sections), `src/farmbench/engine/observe.ts` and `observe-views.ts` (power/export projections), `src/farmbench/engine/{scoring,automation,farm-security,herd-work,events,automation-assets,fuel-pricing}.ts` (grep + windows)
- `src/farmbench/tools/registry/{operations,diversification,water,inputs,infrastructure,finance-credit}.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/validity/authority-map.ts`
- `src/farmbench/catalog/data/products/utility.json`, `manifest.json`, `src/farmbench/catalog/data/water/water.json`

## Not run

- `--seed 1` 365-day dispatcher probe (batch rule: no runtime probes)
- Full test suite / `lat check` chain (batch rule)

## Environment limitations

None encountered: no EIO on any read path during this prompt.

## Corroboration

Behavior claims are source-traced; where a test exists it is named only as corroboration (`tests/unit/sales-tails-energy.test.ts` for the standalone surplus helper), never as runtime evidence.
