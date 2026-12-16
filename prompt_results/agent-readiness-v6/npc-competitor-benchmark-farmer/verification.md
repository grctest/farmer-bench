# Verification - NPC-competitor benchmark farmer

## Checked this session (source-verified)

- `src/farmbench/runner/competitors.ts:223` `shareArenaCapacity`; consumers only in `src/farmbench/tools/registry/advanced-systems.ts:2872` and `src/farmbench/validity/competitors.ts`.
- `src/farmbench/tools/registry/logistics.ts:285` `competitorQueueBuForDay`, consumed at `:471,562,679,1347`.
- `src/farmbench/engine/competitor-arena.ts:34` `competitorBookedUnits`, `:119` opening booked units, `:208,239-240` `contractorSource`.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No competitor-arena 365-day run.
- Opening/tick/reporting stages traced from lat.md owners and named symbols.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
