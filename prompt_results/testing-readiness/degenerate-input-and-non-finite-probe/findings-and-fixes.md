# Findings and fixes - degenerate-input and non-finite probe

Severity-ranked. No guard weakened, no fixture edited, no source changed.

## F1 - LOW (defense in depth): `growingCropValueCents` emits NaN on a 0/0 GDD stand

- Evidence: runtime-probed (`/tmp/opencode/probe57.ts`) + source-verified.
- Where: `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`
  (42-67, division at 48); propagated by
  `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (63) and caught only
  by the bucket guard in `src/farmbench/engine/scoring.ts#assembleNav`
  (1008-1013).
- Why it matters: `Math.min(1, 0/0)` is `NaN`; the zone-NAV path returned
  `{ growing: NaN }` and `computeNav` then threw
  `RangeError: NAV bucket growingCrops must be a safe integer`. Committed state
  cannot reach it (`phenology.ts` 36 and `invariants.ts` 1082-1085 reject a
  non-positive `gddTarget`), but a hand-built or legacy stand gets a generic
  bucket error instead of a specific degenerate-input rejection.
- Fix: in `growingCropValueCents`, require `Number.isFinite(stand.gddTarget) &&
  stand.gddTarget > 0` (and finite accrued GDD) and return 0 or throw a typed
  `RangeError`; mirror the safe-integer check in `zoneCropValues`. Regression:
  a stand with `gddAccrued: 0, gddTarget: 0` must yield 0 or a typed rejection,
  never `NaN`.

## F2 - LOW (schema boundary): the shared arg vocabulary accepts unsafe-integer and fractional money values

- Evidence: runtime-probed + source-verified.
- Where: `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`
  (1841-1859, `NUMERIC_TOOL_ARGS` at 1849) emits plain `{ type: 'number' }`
  for money/quantity keys; the `borrow_operating_line` schema reuses it via
  `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs` (17-43);
  `src/farmbench/runner/tool-validation.ts#validateToolArgs`
  (252-327) therefore accepted `2**53` and `1.5`; the handler guard is
  `src/farmbench/tools/registry/finance.ts` (378-385).
- Why it matters: the prompt's criterion "unsafe arguments rejected at the
  schema boundary" is not met literally. Safety depends on every handler
  repeating `Number.isSafeInteger`, and the vocabulary is shared across
  hundreds of tools.
- Fix: emit `Type.Integer({ minimum, maximum: Number.MAX_SAFE_INTEGER })` for
  cents/head/kilogram keys in the fallback vocabulary, or add one
  safe-integer refinement applied to all numeric tool schemas. Regression:
  `validateToolArgs(borrow_operating_line, {amountCents: 2**53})` must return
  `ok: false`.

## F3 - INFO (ergonomics): `roundHalfEvenRatio` with number arguments throws the wrong error

- Evidence: runtime-probed.
- Where: `src/farmbench/core/money.ts#roundHalfEvenRatio` (49-71): the guard is
  `denominator === 0n`, so `(1, 0)` from untyped JS throws
  `TypeError: Invalid mix of BigInt and other type` before the intended
  `RangeError: denominator must not be zero`.
- Why it matters: TypeScript callers cannot reach it, but JS callers get a
  confusing message.
- Fix: validate `typeof numerator === 'bigint' && typeof denominator === 'bigint'`
  first and throw a clear `TypeError`.

## Resolved since the prior report

- The `lat.md/provenance-integrity.md` claim that canonical JSON rejects `-0`
  now matches the code: it documents normalization to `0`, and the probe
  confirms `canonicalStringify(-0) === '0'`.
