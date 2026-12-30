# Verification

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Method

- Read every non-test Markdown file at the top level of `lat.md/` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
  `CHANGELOG.md`, focusing on `crops.md`, `land-water.md`, `crop-operations.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`, `scoring.md`,
  `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`.
- Traced the `grape` block from `TOOL_REGISTRY` → `providerVisibleTools` /
  `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
  `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → persisted
  state → observation → ledger → scoring → invariants.
- Counted symbol occurrences across `src/farmbench` (tests excluded) and checked
  every anchor's declaration and live caller.
- Evidence classes: `source-verified` for all claims; committed test files cited
  as `committed-artifact` only. **No `runtime-probed` claim is made.**
- Not run (deliberately): `bun test`, the full `bun run check` chain, a live
  model provider, any dispatcher probe. A `tsc --noEmit` typecheck was started but
  did not return inside the audit window, so no typecheck result is claimed.

## Audit frame (recorded for a future probe, not executed)

| Knob | Recorded value |
|---|---|
| Seed | `scenario-crops-only` |
| Opening scenario | `crops-only-year`, `days: 365` (`src/farmbench/runner/scenario-library.ts:79`) |
| Ruleset | default realism, `difficulty: standard`, `perturbation: none` |
| Horizon | 365 days (yearIndex 0 only); 1095-day comparison horizon |
| Block | `grape`, `open_center`, 1 acre, `cropLoadPct` 70 |

## Source symbol anchors

Counts are occurrences in the declaring file, except the cross-`src/farmbench`
counts in the first block (test files excluded) on 2026-12-29.

| Anchor | File | Declared | Occurrences |
|---|---|---|---|
| `PERENNIAL_PROFILES` | `src/farmbench/engine/perennial-blocks.ts` | yes | 28 |
| `isPerennialCropId` | `src/farmbench/engine/perennial-blocks.ts` | yes | 16 |
| `isTrainingSystem` | `src/farmbench/engine/perennial-blocks.ts` | yes | 7 |
| `MAX_BLOCK_YIELD_HISTORY` | `src/farmbench/engine/perennial-blocks.ts` | yes | 6 |
| `blockStructureId` | `src/farmbench/engine/perennial-blocks.ts` | yes | 7 |
| `perennialBlockValueCents` | `src/farmbench/engine/perennial-blocks.ts` | yes | 6 |
| `establishBlock` | `src/farmbench/engine/perennial-blocks.ts` | yes | 3 |
| `pruneBlock` | `src/farmbench/engine/perennial-blocks.ts` | yes | 5 |
| `thinFruit` | `src/farmbench/engine/perennial-blocks.ts` | yes | 3 |
| `harvestBlock` | `src/farmbench/engine/perennial-blocks.ts` | yes | 5 |
| `perennialBlockFactor` | `src/farmbench/engine/perennial-blocks.ts` | yes | 10 |
| `recordBlockYield` | `src/farmbench/engine/perennial-blocks.ts` | yes | 4 |
| `sellPerennialFruitLot` | `src/farmbench/engine/perennial-blocks.ts` | yes | 3 |
| `removeBlock` | `src/farmbench/engine/perennial-blocks.ts` | yes | 3 |
| `perennialBlockAlerts` | `src/farmbench/engine/perennial-blocks.ts` | yes | 5 |
| `perennialBlockToolEntries` | `src/farmbench/tools/registry/perennial-blocks.ts` | yes | 3 |
| `lienSaleGuard` | `src/farmbench/engine/lender.ts` | yes | 41 |
| `buildObservation` | `src/farmbench/engine/observe.ts` | yes | 24 |
| `VERNALIZATION_REQUIRED_CHILLING_HOURS` | `src/farmbench/engine/phenology.ts` | yes | 3 |
| `cropCoefficient` | `src/farmbench/engine/weather.ts` | yes | 3 across src (`agronomy.ts:160,1970`) |
| `FROST_CROP_HARDINESS_C` | `src/farmbench/engine/weather.ts` | yes | 3 |
| `frostHarvestGateForField` | `src/farmbench/engine/water-operations.ts` | yes | 2 across src (also `tools/registry/perennial-blocks.ts:18`) |
| `CROP_IDS` | `src/farmbench/catalog/schemas.ts` | yes | 8 (per-file) |

All anchors resolve; none is declaration-only (each is called from at least one
live path — e.g. `establishBlock` via `tools/registry/perennial-blocks.ts:206`,
`perennialBlockAlerts` via `observe-views.ts:7612`, `lienSaleGuard` via
`sellPerennialFruitLot` and `removeBlock`).

## Source files cited

- `src/farmbench/engine/perennial-blocks.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/water-operations.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/finance/structure-wear-night.ts`
- `src/farmbench/tools/registry/perennial-blocks.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/structures.ts`
- `src/farmbench/tools/registry/community.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/registry/value-added-processing.ts`
- `src/farmbench/runner/scenario-library.ts`
- `src/farmbench/runner/results.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Determinism and tool-surface checks (source-verified)

- Nine `perennialBlockToolEntries` names each registered exactly once
  (`rg` count = 1 each); no alias duplicates, no placeholder entries.
- Phase declarations: `establish`, `prune`, `thin`, `harvest`, `sell`, `record`,
  `remove` are `M/A/E`; `get_perennial_profiles` and `get_perennial_status` are `*`.
- `availableToolsForState` offers all nine at every morning/afternoon/evening
  (none has `available()` or `prerequisite` overrides); they disappear in night
  and reflection as designed by the phase index.
- Every arg is read through `stringArgAny`/`numberArg` with the `_` aliases or
  normalised by `normalizeToolArgKeys`; no caller price/grade key is consumed.
- `harvestBlock` calls `perennialBlockFactor` (settlement consumer); the annual
  stand path calls it too (`agronomy.ts:1880`), returning 1 for a block-free field.
- `recordBlockYield` history is bounded at 4 (`slice(-MAX_BLOCK_YIELD_HISTORY)`);
  skipped/advisory markers never enter the biennial mean.
- `assertStateInvariants` (`invariants-extra.ts:582-600`) validates the block
  payload on every tick; no structure pairing assertion exists (F-2).

## Gaps not verifiable without a runtime probe

- Whether a fixed-seed 365-day run completes and reaches a terminal state without
  a harness fault (source-only reasoning says yes: every rejection returns a
  state; the only throws are invariant `TypeError`s on malformed state).
- Whether the multi-year (1095-day) `grape` harvest/sale leg behaves as the
  source implies (not exercised; no scenario in `scenario-library.ts` covers it).
- Whether the numeric `tsc --noEmit` typecheck passes with the F-4 return-type
  drift. A `bunx tsc --noEmit` run was started with a 900 s timeout, produced no
  output and was cut at the timeout, so no typecheck result is claimed (note that
  `| head -40` masks the timeout exit code).

## Summary

- Anchors checked: 22; missing: 0; declaration-only: 0.
- Tool names registered: 9; duplicates: 0; permissive tools: 1
  (`sell_perennial_fruit`, F-1).
- Findings: 0 Critical, 0 High, 2 Medium (F-2, F-5), 5 Low (F-1, F-3, F-4, F-6,
  F-7).
- Overall verdict: **Partially functional** (technical support source-verified;
  in-year monetisation impossible by design; economic result is a capital / NAV
  play; no runtime probe).
