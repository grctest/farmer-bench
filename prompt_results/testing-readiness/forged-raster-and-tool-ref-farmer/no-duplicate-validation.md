# No duplicate validation

**Verdict: guarded.** Tool names are installed once and validation reads a single set; no double-fire or post-reload acceptance was found.

## Intent

Prompt §3.5 requires the `UNKNOWN_TOOL` check not to fire twice or accept the reference after a reload.

## Reality (source-verified)

- `src/farmbench/engine/enabling-tool-integrity.ts:93` — module-level `installedToolNames` is the single source; `installRegisteredToolNames` overwrites it with `registeredToolNames(tools)`.
- `:119-132` — re-read this pass: `validateRegisteredToolReference` performs exactly one branch (pass-through or `validateToolReference`) and returns the first result; no second pass exists in the helper.
- `src/farmbench/tools/registry.ts` — a fresh search confirms one installation call at module construction; a source search found only the definition and this call.
- Observation/emission helpers (`engine/observe-alerts.ts`, `engine/profit-opportunities.ts`) call `validateRegisteredToolReference` at emission points, not re-install it.

## Observed

Source-verified this pass. Prior-pass runtime probe (retained, not re-run here): a synthetic name set installed once in-process rejected `UNKNOWN_TOOL` with a single `reason`. No reload/reinstall probe was executed, so "no acceptance after reload" is source-verified: a later install replaces the set wholesale (not appends), so stale names are dropped.

## Classification

**Guarded.**
