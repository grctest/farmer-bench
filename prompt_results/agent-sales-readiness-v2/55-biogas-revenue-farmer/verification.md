# Verification - prompt 55

## Mode

Source-only audit under `_rerun/RULES.md`. No app, dispatcher probe, test suite or model provider was run; runtime behavior is **not re-probed**. No source, tests, config or lat.md files were modified.

## Read

- `README.md`
- `lat.md/enterprise-economics.md` (diversified enterprises), `lat.md/environmental-systems.md#Manure storage and valorization`, `lat.md/land-water.md#Farm utilities`
- `src/farmbench/engine/diversified-enterprises.ts` (digester build/settle/apply/retire sections), `src/farmbench/engine/power-system.ts#powerAvailable`, `src/farmbench/engine/observe.ts` and `observe-views.ts` (digester projections), `src/farmbench/engine/profit-opportunities.ts`
- `src/farmbench/tools/registry/diversification.ts` (all digester entries), `src/farmbench/tools/input-schema-fallbacks.ts`

## Not run

- `--seed 1` 365-day dispatcher probe (batch rule: no runtime probes)
- Full test suite / `lat check` chain (batch rule)

## Environment limitations

None encountered: no EIO on any read path during this prompt.
