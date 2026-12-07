# Stage: schema coverage and dispatch schema

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Provider schema `exportToolSchemas` | yes | yes | prompt build | yes | JSON schema | static | yes |
| `fallbackInputSchema` | yes | yes | registry build | yes | closed schema | static | yes |
| `validationSchemaFor` | yes | yes | registry build | **over-broad** | closed global union | static | yes |
| `validateToolArgs` | yes | yes | every call | yes | issues | per call | yes |
| `withRequiredArgs` | yes | yes | registry build | yes | anyOf groups | static | yes |

## Trace

- Tool/schema: `exportToolSchemas` (`src/farmbench/tools/registry.ts:844-891`) emits one descriptor per non-placeholder tool plus consultation and env alias tools.
- Registration/availability: `fallbackInputSchema` builds a per-tool closed schema from `fallbackArgKeysFor(name)` with `additionalProperties: false` (`registry.ts:260-273`).
- Handler: `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:106-157`) normalizes, rejects `dry_run` when unsupported, enforces the strict-schema opt-in, compiles the schema with the shared Ajv, and returns structured issues.
- Engine mutation: none; validation is before dispatch.
- Scheduler/Night caller: every tool call goes through the dispatcher (`src/farmbench/runner/dispatcher.ts:1272-1283`).
- Persisted state/invariants: not applicable.
- Observation/alert: issues carry instance paths and Ajv messages.
- Ledger/NAV: not applicable.

## Gap SCH-01: dispatch schema is the global union

For every generated tool, `validationInputSchema` is `validationSchemaFor(domain, true)` (`registry.ts:616-638`). That schema is `additionalProperties: false` but its `properties` are `VALIDATION_ARG_KEYS`, the union of every tool's keys (`registry.ts:238-257`, `426-441`). So a generated tool accepts any known key from any other tool; for example `spray_field` with an extra `herdId` passes dispatch validation and the handler ignores it. The provider-facing schema would reject it because it is built per tool. The two views disagree, which is exactly the fuzz objective.

## Gap SCH-04: no size bounds on most fallback keys

`toolArgSchema` returns `{ not: { type: 'null' } }` for untyped keys (`src/farmbench/tools/input-schema-fallbacks.ts:1408-1431`). Only a few keys set `maxItems` (`zones` 256, `rates` 6, `deliveryDays`) and none set `maxLength`. An oversized string or array for a key such as `notes` or `documents` is accepted at the boundary. Handlers and state caps may bound it later, but the boundary does not.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
