# Verification - transplant nursery farmer

## Checked this session (source-verified)

- `src/farmbench/engine/transplants.ts:342-346` `weatherFactorForNightMin` (0.9/0.95/1).
- `:349-357` `transplantWeatherFactor`.
- `:359-380` `transplantEstablishmentPreview`.
- `:440-475` `useTransplantBatch` guards (no health check).

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No nursery 365-day run.
- Batch identity, alerts and economics traced from lat.md owners and named symbols.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
