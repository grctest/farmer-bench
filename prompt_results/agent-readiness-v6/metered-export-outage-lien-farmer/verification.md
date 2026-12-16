# Verification - metered-export-outage-lien farmer

## Checked this session (source-verified)

- `src/farmbench/engine/power-system.ts:120-158` `generatorInfrastructureFactor` and `generatorUsable`.
- `:630-665` `settlePowerExport` grid check and `GRID_DOWN` payload.
- `:715-742` meter accumulation and once-keyed settlement writes.
- `src/farmbench/tools/registry/diversification.ts:82-124` `powerExportLienBlock`, shared alias handler, ignored args.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- MEX-03 was not confirmed: `recordCollateralPledge` validation was not re-read.
- No export/outage 365-day run.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
