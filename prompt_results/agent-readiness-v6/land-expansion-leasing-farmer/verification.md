# Verification - land expansion / leasing farmer

## Checked this session (source-verified)

- `src/farmbench/engine/lease-engine.ts:999-1072` `renegotiateLeaseRent` - caller-requested rent accepted within 0.9x-1.1x fair.
- `src/farmbench/tools/registry/community.ts:1687` `negotiate_lease`; `src/farmbench/tools/registry/land-auctions.ts:675` `request_rent_renegotiation`; `src/farmbench/tools/registry.ts:509` `request_rent_renegotiation` alias.
- `src/farmbench/engine/lease-engine.ts#RENT_RENEGOTIATION_EXPIRY_DAYS` 14 and `#rentRenegotiationDeadline`.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No 365-day expansion run.
- Capital, land-auction, water, machinery and settlement stages were traced from lat.md owners and named symbols rather than full handler reads.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
