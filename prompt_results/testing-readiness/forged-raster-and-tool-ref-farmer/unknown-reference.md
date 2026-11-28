# Unknown reference

**Verdict: guarded after registry installation; pass-through before it is a documented design choice.**

## Intent

`lat.md/v6-remediation.md#Schema, observation and NAV` says `validateRegisteredToolReference` returns `EMPTY_REFERENCE`/`UNKNOWN_TOOL` once names are installed and deliberately passes references through before installation; `error-model.md#Validation boundaries` requires explicit rejections at boundaries.

## Reality (source-verified)

- `src/farmbench/engine/enabling-tool-integrity.ts:32` — `EMBEDDED_ACTION = /\s+action[:=]\s*(.*)$/i`; `parseToolReference` strips an ` action:`/` action=` suffix.
- `:58-85` — `validateToolReference(reference, toolSource)` returns `EMPTY_REFERENCE` for a blank tool and `UNKNOWN_TOOL` when the name is absent from the source.
- `:93-132` — `installedToolNames` starts `undefined`; re-read this pass, `validateRegisteredToolReference` still passes through unchanged until `installRegisteredToolNames` is called, then delegates to `validateToolReference`.
- `src/farmbench/tools/registry.ts` — `installRegisteredToolNames(providerVisibleTools())` at registry construction.

## Observed

Source-verified this pass. Prior-pass runtime probe values (retained, not re-run here): before install `validateRegisteredToolReference('')` → `{ok:true, tool:''}` and `'UNKNOWN_TOOL'` → `{ok:true}`; after installing `['get_grid_status','sell_spot']`, `'UNKNOWN_TOOL'` → `{ok:false, reason:'UNKNOWN_TOOL'}` and `'sell_spot'` → `{ok:true}`. The embedded-action suffix is ` action:`/` action=`, not `:`.

## Classification

**Guarded** for provider-facing construction. The empty-reference pass-through before install is intentional for bare fixtures but means blank references are not rejected at the earliest possible point — an OPEN Design note in `findings-and-fixes.md`.
