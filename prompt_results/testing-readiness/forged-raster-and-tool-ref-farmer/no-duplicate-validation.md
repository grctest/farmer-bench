# No duplicate validation

**Verdict: guarded.** Tool names are installed once and validation reads a single set; no double-fire or post-reload acceptance was found.

## Intent

Prompt §3.5 requires the `UNKNOWN_TOOL` check not to fire twice or accept the reference after a reload.

## Reality (source-verified)

- `src/farmbench/engine/enabling-tool-integrity.ts:93` — module-level `installedToolNames` is the single source; `:100-104` `installRegisteredToolNames` overwrites it with `registeredToolNames(tools)`.
- `:119-132` — `validateRegisteredToolReference` performs exactly one branch (pass-through or `validateToolReference`) and returns the first result; there is no second validation pass in the helper.
- `src/farmbench/tools/registry.ts:647` — one installation call at module construction; a source search for `installRegisteredToolNames` found only the definition and this call.
- `src/farmbench/engine/observe-alerts.ts:45,186,425,1584,2314` and `engine/profit-opportunities.ts:793` call `validateRegisteredToolReference` at emission points, not re-install it.

## Observed (runtime-probed)

The probe installed a synthetic name set once in-process; `UNKNOWN_TOOL` was rejected after that single installation with one `reason` field. No reload/reinstall probe was executed, so the "no acceptance after reload" portion is source-verified rather than runtime-probed.

## Classification

**Guarded.** If a future reload calls `installRegisteredToolNames` again, the set is replaced wholesale (not appended), so stale names are dropped; a name absent from the new set will be rejected.
