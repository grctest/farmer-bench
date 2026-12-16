# Verification - honey farmer

## Checked this session (source-verified)

- `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts` (full handler): caller-supplied moisture/purity/temperature/humidity/days re-grade and revalue every honey lot; smoke taint is engine-read and echoed as ignored.
- `src/farmbench/engine/bees.ts:346` `deriveSplitReady` - no caller found by repo-wide grep.
- `src/farmbench/tools/livestock/apiary.ts:1-80` - single `manage_bees` entry at order 82, alias routing, honey-trade block, fall-through.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:153-155,1304` - `labourRateCentsPerHour` handler reads.
- `src/farmbench/engine/apiary-quality.ts:639-648` - labour-rate input and 1,800 default.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No fixed-seed apiary run.
- Contract, colony, and sale stages were traced from lat.md owners and named registry symbols rather than full handler reads.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.

## Residual risk

- Whether a caller can also improve `honeyGrade` at the sale outlet (rather than NAV only) was not re-probed; the sale path is documented to allow a caller grade to lower, never raise, the state grade.
