# Stage: alias normalization

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TOOL_ARG_ALIASES` | yes | yes | normalizer | yes | static table | static | yes |
| `normalizeToolArgKeys` | yes | yes | dispatcher + validation | yes | normalized args | per call | yes |
| `stringArgAny` legacy fallbacks | yes | yes | handlers | yes | handler reads | per call | yes |

## Trace

- Tool/schema: aliases are declared in `src/farmbench/tools/registry-types.ts:274-351` and generated aliases derive from the fallback table (`registry-types.ts:251-262`).
- Registration/availability: `normalizeToolArgKeys` is called by the dispatcher before validation (`src/farmbench/runner/dispatcher.ts:1272`) and again inside `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:110`).
- Handler: normalization mirrors a non-empty snake string or finite number to the camel key only when the camel value is absent/empty/mistyped, and never deletes the original (`registry-types.ts:358-406`). The `lot_id` to `inventoryLotId` and numeric `quantity` to `quantityL`/`quantityKg` legacy mappings are applied last (`registry-types.ts:383-404`).
- Engine mutation: none.
- Scheduler/Night caller: all tool calls.
- Persisted state/invariants: not applicable.
- Observation/alert: handlers see canonical keys; `stringArgAny` remains for genuinely different names.
- Ledger/NAV: not applicable.

## Assessment

The rule matches the documented contract (`lat.md/tool-domains.md:53-59`): explicit camelCase wins, originals survive, and `dry_run` is excluded. No crash or silent overwrite was found. Double normalization is idempotent because a second pass sees the mirrored camel value and skips. No finding in this stage.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
