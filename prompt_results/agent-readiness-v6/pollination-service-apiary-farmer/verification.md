# Verification - pollination-service apiary

## Checked this session (source-verified)

- `src/farmbench/tools/livestock/apiary.ts:18-37` - contract routing inside the single `manage_bees` entry.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts:178,234-239,349-354,502-517` - offer ids, field argument, contract field stamping and the `fieldId === undefined` skip in the seam loop.
- `src/farmbench/engine/bees.ts:761-777` - `activePollinationContractColonyIds`; `:780` `isColonyReservedForPollination`.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No pollination-only 365-day run.
- Fee and yield stages were traced from lat.md owners rather than full handler reads.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
