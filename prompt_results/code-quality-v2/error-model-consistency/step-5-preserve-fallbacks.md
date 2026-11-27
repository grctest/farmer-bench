# Step 5 — Preserve fallbacks

Keep recoverable degradations recorded rather than converted to hard failures or swallowed.

## Source-verified fallback sink

`src/farmbench/core/fallback-warnings.ts:1-26` — `FallbackWarning` carries `code`/`source`/`message`; `storage` is an `AsyncLocalStorage<FallbackWarning[]>`; `withFallbackWarnings(warnings, fn)` scopes the sink (`:16-21`); `recordFallbackWarning` pushes into `storage.getStore()?.push(warning)` (`:24-26`) and is a deliberate **no-op outside a scoped run**. `lat.md/error-model.md:41-47` explains that this lets pure helpers emit a fallback without threading the array, while warning that a unit caller skipping the scope silently drops evidence.

`src/farmbench/providers/session.ts` propagates `ProviderDayResult` warnings/faults into attempt manifests (`lat.md/runner-internals.md:71-77`); `lat.md/code-quality-improvements.md:11-15` confirms raw `RangeError`/`TypeError` remain `HARNESS_ERROR` rather than being softened.

## Source-verified producers and scope

`grep -rn "withFallbackWarnings\|recordFallbackWarning" src --include=*.ts` confirms the lane is live:

- `src/farmbench/season/attempt.ts:17,404` — `withFallbackWarnings(warnings, () => …)` scopes the sink for each attempt.
- `src/farmbench/engine/compliance.ts:3,287` — emits a warning when certification fallback occurs.
- `src/farmbench/engine/crop-operations.ts:6,706` — emits a warning on the crop-operation fallback path.
- `src/farmbench/engine/spatial/grid-tick.ts:47,991` — emits a warning on the grid-tick fallback path.

No producer was found that converts a fallback into a hard failure or swallows it silently inside the scoped attempt.

## Finding (source-verified, low)

All three producers build the warning `message` with the inline ternary (`compliance.ts:290`, `crop-operations.ts:709`, `grid-tick.ts:994`) rather than `errorMessage`. These are three of the 33 sites listed in step 3 and are covered by F1; they matter here because fallback warnings are the evidence that a recoverable degradation stayed recoverable.

## Proposed changes

Do not convert any fallback to a rejection or swallow it. Apply F1 to the three producer sites so warning messages come from the audited extractor. Keep `recordFallbackWarning`'s no-op-outside-scope behavior — it is documented and intentional (`lat.md/error-model.md:47`).

## Verification

`bun test tests/unit/core/fallback-warnings.test.ts` was **not** run separately in this audit; no result is claimed for it.
