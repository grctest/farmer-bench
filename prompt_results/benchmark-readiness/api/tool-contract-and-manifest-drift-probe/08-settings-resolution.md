# 8. Settings resolution

## Contract
`loadSettings` validates environment input once; `resolveSeed`/`resolveRunSettings` stay deterministic and comparable (`lat.md/public-api.md#Settings`).

## Evidence
- Code: `src/farmbench/settings.ts#loadSettings` validates a TypeBox schema with `additionalProperties: false`, resolves `dataDir`, normalizes the Ollama URL, defaults `seedMode: 'fixed'`, `logLevel: 'info'`, `maxParallelRuns: 1`.
- Code: `resolveSeed(settings, fallback)` returns the fallback in fixed mode and a UUID in random mode; `resolveRunSettings` layers CLI overrides and defaults `observability: 'full'`, `perturbation: 'baseline'`, `stance: 'pragmatist'`.
- Probe: `settings fixed info 1`; `resolveSeed.fixed: fallback-1`; `resolveRunSettings: full baseline pragmatist`.

## What works
- Validation happens once at load; defaults are deterministic; seed resolution is reproducible by default.

## Gaps
- None observed.

## Fix
- None.

