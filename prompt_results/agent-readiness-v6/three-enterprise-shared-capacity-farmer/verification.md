# Verification - three-enterprise shared capacity farmer

## Checked this session (source-verified)

- `src/farmbench/engine/scheduler/capacity.ts:340-360` - `capacityResourcesForState` derives crew from employed hands and ignores `base.crew`.
- `src/farmbench/engine/active-domains.ts` - domain activation (per lat.md).
- No `enterpriseId` field found in `diversified-enterprises.ts`/`finance-system.ts` postings.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No three-enterprise 365-day run.
- Arbitration and settlement stages were traced from lat.md owners and named symbols rather than full handler reads.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
