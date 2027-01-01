# 3. Preflight

## Contract
`preflightProvider` runs before any attempt, without a probe prompt; one failed preflight aborts the whole matrix before any attempt runs (`lat.md/scoring.md#Season orchestration`, `lat.md/season-workflows.md#Progress and resume`).

## Evidence
- Code: `src/farmbench/season/orchestration.ts#preflightModels` calls `preflightProvider(adapter, modelKey, undefined, { probe: false, ... })`.
- Code: `orchestrateSeason` throws `Provider preflight failed before any attempt: ...` when any entry has `ok: false`, before the worker pool starts.
- Code: preflight is on by default (`options.preflight !== false`).

## What works
- The matrix aborts before attempts on a reported failed preflight.
- `probe: false` keeps scripted providers deterministic and spends no scored tokens.

## Gaps
- `preflightModels` catches adapter construction failures and `continue`s (no entry recorded). That contradicts "one failed preflight aborts the matrix" for adapters that fail to construct: each attempt is later recorded as a `harness_error` instead of the matrix aborting up front.
- Resumed (already-terminal) attempts are excluded from `working` before preflight, so a resumed season with a broken provider adapter can pass preflight silently and only fail if new attempts exist (documented as reuse).

## Fix
- In `preflightModels`, record an `ok: false` entry when `resolveAdapter` throws (include the redacted message) so the existing abort branch covers construction failures too.

