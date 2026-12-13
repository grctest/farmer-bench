# Verification

## Method

- Source-only audit of the named `lat.md` docs (`architecture`, `engine-support`, `spatial-realism`, `design-decisions`, `simulation`, `scoring`, `tool-domains`, `tool-catalog`) and named source files.
- Caller/symbol tracing by workspace grep over `src/`, `scripts/`, `tests/` (`*.ts`).
- No dispatcher probe, `bun` run, app start, full test suite or live model provider, per `_rerun/RULES.md`. `stateHash` comparisons are **not re-probed**.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Verified in source

- `RulesetId` is the single literal `'realism_v1'`; `resolveRunConfig` always stamps it; the invariant rejects other values.
- `SPATIAL_DEFAULTS` is `{cellM:1, zonesEnabled:true, gridEnabled:true}`; `resolveSpatialConfig` fills from it.
- `STANDARD_SPATIAL`, `REALISM_SPATIAL`, `parseRulesetId` do not exist.
- `zonesEnabled`/`gridEnabled` have no physics consumer; `gridTickEnabled` checks only `gridRef` + zones.
- `CANONICAL_SYSTEM_ORDER` is fixed and `assertSameSystemSet` enforces exact membership.
- `runConfig` is canonical state, so spatial flag values reach `stateHash`.

## Not verified (needs runtime)

- Equal `stateHash` for explicit-equal versus implicit flags on a `--seed 1` run.
- Equal NAV with different hashes for `gridEnabled:false`.
- Session versus raw `createRun` hash difference.

All are marked **not re-probed** in the documents.
