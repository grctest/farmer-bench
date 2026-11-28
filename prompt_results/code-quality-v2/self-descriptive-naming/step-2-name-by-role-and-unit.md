# Step 2 — Name by role and unit

No current candidate lacks a unit-bearing name at the public boundary; the prior audit's unit-related examples are all internal locals. Proposed text-only improvements: [source-verified]

- `catalog/loader.ts:164-165` — `const info = await stat(...)` is used as `${info.mtimeMs}:${info.size}`; rename to `fileStat`. The fingerprint input string, ordering (`compareCodeUnits`) and canonical hash are unchanged.
- `runner/dispatcher.ts:779` — `stripUndefinedValues(value)` traverses a tree root; rename the parameter to `input`.
- `runner/dispatcher.ts:841` — `.then((result) => …)` holds a `ToolEnvelope`; rename to `invocationResult`.

Glossary alignment [committed-artifact]: unit-bearing domain names elsewhere already follow `lat.md/glossary.md` (`cents`, `pct`, `-days`, `-acres`). No public API export carries a vague name, so no `api-manifest.json` update is proposed. [source-verified]
