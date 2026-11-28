# Step 2 — Divergent key sets

Evidence: **[SRC]** + **[RT]**.

- `VALIDATION_ARG_KEYS` (`registry.ts:418-432`) now derives from `ALL_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME`, `REQUIRED_TOOL_ARGS`, `CONDITIONAL_REQUIRED_TOOL_ARGS`, plus `strict`, `strictLabelMode`, `dry_run`, `operator`, `use`. [SRC]
- `fallbackArgKeysFor` (`input-schema-fallbacks.ts:881`) derives from `TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS`, and per-tool handler sets. [SRC]
- `registry/schema-extras.ts:40` now derives from `fallbackArgKeysFor` — the prior third authority is gone. [SRC]

Conclusion: the three parallel lists have been reduced to two aggregations over shared primitives; the earlier "adding a key in one place leaves another stale" risk is materially reduced but not eliminated. Treat as Low residual (already reflected in the prior-F2 status), not a new High finding.

- **Result-code divergence (finding 1)**: `bun test tests/unit/crossfixes-codes-schema.test.ts` fails one assertion — expected `[]`, received `["WINDOW_OVERLAP"]` at `:64`. A literal result code emitted by a tool is absent from the registered code seam. [RT]

**Fix**: register `WINDOW_OVERLAP` in `tool-codes.ts` (or reword the emitting tool to a registered code) in an authorized change; add the code to the argument/codes schema test. Keep every published code unchanged otherwise.
