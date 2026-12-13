# Findings and fixes

Ranked by severity. Every finding is source-verified against the current
checkout; none is runtime-probed.

## F-40-1 (Low) - tool references validate the name but not the action

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/enabling-tool-integrity.ts#validateToolReference]]
  (enabling-tool-integrity.ts:58-85),
  [[src/farmbench/engine/enabling-tool-integrity.ts#parseToolReference]]
  (enabling-tool-integrity.ts:32-43); documented in
  [[lat.md/tools.md#Tool contracts and perception]].
- Why: `parseToolReference` extracts `tool action: <value>`, but
  `validateToolReference` checks only `toolSource.has(parsed.tool)`. A hint
  such as `manage_bees action: nonsense` validates as ok, so a text-only agent
  can follow a phantom action.
- Exact fix: resolve the action against the tool's advertised action set
  (from the registry entry) and return a new `UNKNOWN_ACTION` reason when it
  does not resolve; keep `UNKNOWN_TOOL` for the tool itself.
- Positive regression: `manage_bees action: nonsense` fails validation, while
  `manage_bees action: feed` passes.
- Negative regression: a reference with no action still passes on a known
  tool.

## F-40-2 (Low) - empty references pass before the registry is installed

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference]]
  (enabling-tool-integrity.ts:158-171).
- Why: the pre-install branch returns `ok: true` without the
  `EMPTY_REFERENCE` check that `validateToolReference` applies. An empty or
  whitespace reference therefore validates before install and fails after -
  an order-dependent verdict on an input that needs no registry.
- Exact fix: run the empty check first (`normalizeToolReference(reference).tool
  .length === 0` -> `EMPTY_REFERENCE`), then the pass-through.
- Positive regression: `isRegisteredToolReference('')` is false both before and
  after installation.

## F-40-3 (Low) - the `sprayDepositCell` documentation contradicts the live call

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]]
  (grid-tick.ts:856-867, import :96);
  [[src/farmbench/validity/authority-map.ts]] (authority-map.ts:102-110, stale
  `grid-tick.ts:712`); documented in [[lat.md/spatial-internals.md#Cell kernels]].
- Why: the design doc says no live engine system calls `sprayDepositCell`, but
  the default grid tick calls it and writes `damage01` into the quality
  accumulation. In practice the deposit layer is never seeded by any other
  module, so deposit and damage stay zero - the outcome the test wants, for a
  different reason than the doc states.
- Exact fix: correct the doc and the authority-map line reference, and either
  document the fixed-point-at-zero behavior or remove the write path if the
  layer is meant to stay inert.
- Positive regression: a doc/authority check that the cited line calls the
  function.

## Notes (not findings)

- `get_grid_status` is read-only and returns the input state on every branch;
  no summary field is a handler argument.
- Settlement prices read `state.gridQuality` (`gridQualityFactorFor`), not the
  live summary.
- Reinstalling the registry overwrites the module-level name set, so a reload
  cannot widen validation; the set is process-global, and callers needing
  isolation can pass an explicit `toolSource`.
