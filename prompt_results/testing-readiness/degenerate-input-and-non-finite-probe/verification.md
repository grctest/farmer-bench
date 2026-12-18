# Verification - degenerate-input and non-finite probe

## Runtime probes

No provider, no test suite.

```sh
bun /tmp/opencode/probe57.ts
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --script /tmp/opencode/probe57-nav.txt
```

`probe57.ts` exercised `canonicalHash` (NaN, Infinity, 2**53, -0, 42),
`moneyFromCents`, `assertSafeInteger`, `roundHalfEvenRatio`, `allocateMoney`,
`computeNav`/`reconcileNavBreakdown`/`scoreFarmRun` on the seed-1 opening state,
a zero-acre field state, a 0/0 GDD stand through
`growingCropValueCents`/`zoneCropValues`/`computeNav`, zero-head and
zero-request herd removals, and `validateToolArgs` for
`borrow_operating_line` with NaN, Infinity, 2**53 and 1.5.

`probe57-nav.txt` called `get_nav_breakdown`, an invalid `plant_field`, then
`get_nav_breakdown` again; holding/forced totals were unchanged
(22,511,000c / 17,592,600c) and both reconciliations stayed balanced.

## Source checks

- `core/canonical.ts` 54-58, 88-215 (type and shape rejection, `-0` at 111).
- `core/money.ts` 15-35, 38-46, 49-71, 74-92, 95-154.
- `engine/crop-valuation.ts` 42-67; `engine/realism/zone-nav.ts` 17-70;
  `engine/phenology.ts` 36; `engine/state/invariants.ts` 1082-1085.
- `engine/livestock-value.ts` 140-158; `engine/housing-grazing.ts` 142-151.
- `engine/scoring.ts` 886-1014, 1032-1038, 1291-1300, 1424-1460, 1462-1499.
- `engine/state/invariants.ts` 127-273.
- `runner/tool-validation.ts` 252-327; `catalog/validate.ts` 13;
  `tools/input-schema-fallbacks.ts` 1883-1926;
  `tools/registry/finance.ts` 367-385.

## Not re-probed

- An end-to-end zero-acre harvest through the play CLI (needs field mutation);
  the harvest arithmetic is source-verified as multiplication-only.
- Every one of the hundreds of tool schemas for unsafe-integer admission; one
  representative money tool was probed and the vocabulary is shared.
- `bun test`, coverage, golden tests, the `check` chain and benchmark scripts
  were not run.
