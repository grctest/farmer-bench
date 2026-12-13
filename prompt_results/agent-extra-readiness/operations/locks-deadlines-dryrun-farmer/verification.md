# Verification

## What was done

- Read `lat.md/error-model.md#Tool result codes`, `lat.md/tool-domains.md#Dry run`, `lat.md/tools.md#Observations` and the root `README.md`.
- Traced `invokeTool` and its live callers, the three-strike lock check and its four clear sites, `lockedUntilPhase` metadata and `phaseLockRecovery`.
- Read `tools/dry-run.ts` end to end, `tools/registry.ts#toolAcceptsDryRun`/`DRY_RUN_DOMAINS`, dispatcher dry-run special cases, and `tool-validation.ts` dry-run admission.
- Checked deadline producers (`observe-alerts.ts#namedDeadlines`), enabling-tool validation and the observation projection.

## What was not done (batch rules)

- No dispatcher or `--seed 1` runtime probe; no app run; no live model provider. Runtime behaviour is **not re-probed**.
- No full test suite or check chain was executed.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Environment

- No mount EIO was observed on the paths read for this prompt.

## Confidence

High on the lock/dry-run call graph; medium on F1's user impact (source-verified, not probed); F4 is explicitly latent.
