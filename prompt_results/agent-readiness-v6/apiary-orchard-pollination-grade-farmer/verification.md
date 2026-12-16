# Verification - apiary-orchard pollination-grade farmer

## Checked this session (source-verified)

- `src/farmbench/engine/perennial-blocks.ts:114-190` bearing ages (apple 4, grape 3, peach 3, cherry 5, strawberry 1), `:981` `NOT_BEARING`, `:1521-1560` `yearsToBearing`/`bearsWithinHorizon`.
- `src/farmbench/engine/apiary-gates.ts:144-174` `contractBloomSpray`.
- `src/farmbench/engine/bees.ts:1690-1740` contract settlement consuming spray evidence.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No orchard/apiary 365-day run.
- Placement and settlement stages traced from lat.md owners and named symbols.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
