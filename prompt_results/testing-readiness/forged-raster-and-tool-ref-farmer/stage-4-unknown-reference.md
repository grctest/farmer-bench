# Stage 4 — Unknown reference

Requirement: `validateRegisteredToolReference` must catch `UNKNOWN_TOOL` exactly once names are installed.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `validateRegisteredToolReference`, `validateRegisteredToolReferenceStrict`, `installRegisteredToolNames` (`src/farmbench/engine/enabling-tool-integrity.ts:100-171`) | source-verified |
| Reachable | Observation builders and alert resolution across `engine/observe*.ts`, `engine/zone-observability.ts`, `tools/registry/*` | source-verified |
| Executed | After install, a name absent from `installedToolNames` returns `UNKNOWN_TOOL` (`enabling-tool-integrity.ts:58-85, 158-171`) | source-verified |
| Effective | Strict variant asserts installation, so unknown-before-install resolves to `UNKNOWN_TOOL` rather than passing (`enabling-tool-integrity.ts:122-146`) | source-verified |
| Observable | Structured result `{ ok:false, reason:'UNKNOWN_TOOL' }` | source-verified |
| Settled/durable | Validation is pure; no state is mutated | source-verified |
| Repeatable/economical | Deterministic set membership | source-verified |

## Trace

`validateToolReference` returns `EMPTY_REFERENCE` for an empty name and `UNKNOWN_TOOL` when the source does not have the name (`enabling-tool-integrity.ts:58-85`). The registry pushes provider-visible names once at construction (`enabling-tool-integrity.ts:95-104`). The non-strict wrapper deliberately passes references through before installation so bare state builders stay comparable (`enabling-tool-integrity.ts:148-171`), which is documented as intended (`lat.md/scoring.md:71`, `lat.md/tools.md:39`, `lat.md/providers.md:76`). Session boot asserts installation (`assertRegisteredToolsInstalled`, `enabling-tool-integrity.ts:113-131`; `runner/dispatcher.ts:384`), so once names are installed an unknown reference is caught exactly once per call. The pre-install pass-through is a documented boundary, not a duplicate or silent acceptance after install.

No finding: this stage is fully functional. See [stage-5-no-duplicate-validation.md](stage-5-no-duplicate-validation.md) for the reload nuance.
