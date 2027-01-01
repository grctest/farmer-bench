# 7. Version pins

## Contract
`VERSION`, `ENGINE_VERSION` and `SCHEMA_VERSION` appear in provenance and gate checks (`engineBuildHash`, `SCHEMA_VERSION` migration gate) (`lat.md/public-api.md#Versioning`).

## Evidence
- Code: `src/farmbench/version.ts` → `VERSION = '0.1.1'`, `ENGINE_VERSION = '0.1.1'`, `SCHEMA_VERSION = 1`.
- Probe: `versions 0.1.1 0.1.1 1`.
- Code: `src/farmbench/season/attempt.ts` stamps `engineBuildHash` into provenance and `cliRunnerIdentity` from `VERSION`; `src/farmbench/persistence/run-store.ts#openRunStore` refuses a database newer than the supported schema; `migrations.ts#latestSchemaVersion` is the ceiling.

## What works
- All three constants are exported through `public/ops-config.ts` and consumed in provenance/migration gates.
- The schema version gat is enforced at store open and step method boundary.

## Gaps
- `VERSION` and `ENGINE_VERSION` are independently hand-bumped strings; nothing enforces they agree or that an engine code change bumps `ENGINE_VERSION` except the separate release workflow (documented).

## Fix
- None critical; consider asserting `VERSION === ENGINE_VERSION` in a gate if the equality is intended (docs state they are both `0.1.1`).

