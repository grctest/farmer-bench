# Stage 2 — Patch discipline

**Question:** are structured and legacy patch forms disjoint, and does an identical rewrite create no archive churn?

**Contract:** `lat.md/agent-memory.md#Updates and patches` — `parseMemoryPatch` "accepts either a structured `patch` … or a legacy `section`/`value` pair, a `deleteSection`, or a `scratchpad` string — never a mixture of the two forms"; `applyMemoryPatch` "archives every previous value it overwrites or deletes, detects structured changes by `JSON.stringify` comparison so an identical re-write creates no churn."

## What works (source-verified)

- `src/farmbench/engine/memory.ts#parseMemoryPatch` (lines 349–538) rejects a structured `patch` combined with `section`/`value`/`deleteSection`/`scratchpad` (lines 379–392), rejects `confirm_delete` without a structured patch (line 413), rejects `scratchpad` mixed with a section update/deletion (lines 425–431), requires `section` and `value` together (lines 432–438), rejects update+delete (line 439), rejects an empty patch (lines 446–452), rejects unknown fields (lines 358–375), and enforces the published character caps (lines 478–522).
- `src/farmbench/engine/memory.ts#parseMemoryEntryPatch` (lines 277–345) validates section names, entry ids, per-section schemas (`memoryEntryFields`, lines 158–180) and null-deletes; `parseMemoryEntry` (lines 220–274) enforces required/optional fields, positive safe-integer day fields, `status` enum, `refs` non-empty string array, and the 2,000-character cap.
- `src/farmbench/engine/memory.ts#applyMemoryPatch` archives only on a real change: legacy compares strings (line 559), structured compares `JSON.stringify` (lines 605–608), so an identical re-write with identical key order creates no archive entry.
- `src/farmbench/engine/memory.ts#applyMemoryPatch` copies section and entry dictionaries before mutation (lines 546, 554, 587) and installs entries with `Object.defineProperty` as enumerable/configurable/writable (lines 617–622), so prior `MemoryState` objects are not aliased and canonical hashing sees every field.
- The dispatcher adds real gates: `src/farmbench/tools/registry/memory.ts#update_memory` rejects unknown refs (`UNKNOWN_ID`, lines 432–443), enforces `MEMORY_SECTION_ENTRY_LIMIT` with `MEMORY_SECTION_FULL` (lines 444–470), and requires `confirmDelete` for >3 deletes or any delete referencing an open id (`CONFIRM_REQUIRED`, lines 472–500).

## What is broken or missing

- **HIGH — the documented patch arguments are not exposed on `update_memory`'s generated schema.** Live caller chain:
  - `src/farmbench/runner/dispatcher.ts#invokeToolCore` → `validateToolArgs` (line 1362) → Ajv on a closed `validationInputSchema` (`additionalProperties: false`).
  - `src/farmbench/tools/registry.ts#fallbackInputSchema` (lines 435–465) → `mutationToolArgKeys` (lines 392–413) keeps only keys whose words appear in the description; `src/farmbench/tools/input-schema-fallbacks.json#tools.update_memory` supplies only the generic vocabulary, which contains none of `patch`, `scratchpad`, `section`, `value`, `deleteSection`, `confirm_delete`.
  - Schema-constant inspection: `update_memory` provider props are `["action","collateralValueCents","collateral_value_cents","limit","verb"]`. Its validation schema (domain-wide, from `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS`, lines 1167–1191) includes `patch`, `section`, `value`, `archive`, `entry_id`, `refs`, `cursor` but **not** `scratchpad`, `deleteSection`, or `confirm_delete`.
  - Consequences: `{scratchpad:'…'}`, `{deleteSection:'notes'}`, and `{patch:{…}, confirm_delete:true}` are rejected with `VALIDATION_ERROR` before `tools/registry/memory.ts#update_memory` → `parseMemoryPatch` → `applyMemoryPatch` can run. In particular, the `CONFIRM_REQUIRED` guard at lines 491–499 can never be satisfied, so any delete of >3 entries or of an entry with an open ref is **permanently blocked** — a silent functionality loss behind a validation error. Structured `patch` and legacy `section`/`value` do pass Ajv (they are in the domain-wide validation schema) and are skipped by `tool-validation.ts#unsupportedToolArgs` because they are not declared in the provider `inputSchema` (line 151), but a schema-conformant agent cannot see them and would have to guess the key names.
- **LOW — an identical rewrite with reordered keys churns the archive.** `applyMemoryPatch` compares `JSON.stringify(previousEntry) !== JSON.stringify(entry)` (line 607), which is insertion-order sensitive, and `parseMemoryEntry` preserves input key order (lines 255–265). The repo already has an order-independent `src/farmbench/core/canonical.ts#canonicalStringify` (sorts keys, lines 198–199, 217). The documented "identical re-write creates no churn" therefore fails when the caller sends the same fields in a different order.

## How to fix

- In `src/farmbench/tools/registry/memory.ts#memoryToolEntries`, give `update_memory` a **hand-written `inputSchema`** declaring `patch` (object), `confirm_delete` (boolean), `section` (enum `MemorySection`), `value` (string), `deleteSection` (enum), `scratchpad` (string), `additionalProperties: false`, plus a description enumerating the argument names. Register those keys as honoured in `AUDITED_TOOL_ARG_KEYS['update_memory']` (`input-schema-fallbacks.ts`) and add `scratchpad`/`deleteSection`/`confirm_delete` to `ALL_TOOL_ARG_KEYS`/`VALIDATION_ARG_KEYS` (or rely on the hand-written `validationInputSchema`) so `unsupportedToolArgs` does not reject them.
- In `src/farmbench/engine/memory.ts#applyMemoryPatch` line 607, compare with `canonicalStringify` from `../core/canonical.ts` instead of `JSON.stringify` so key-order-only differences do not create archive entries; add a source comment tying this to the "identical re-write creates no churn" contract.

## Evidence

- source-verified: `memory.ts` lines 158–180, 220–345, 349–538, 541–637; `tools/registry/memory.ts` lines 414–512; `runner/dispatcher.ts` line 1362; `runner/tool-validation.ts` lines 134–160, 252–327; `tools/registry.ts` lines 392–413, 435–465, 844–905; `input-schema-fallbacks.ts` lines 1167–1191; `input-schema-fallbacks.json#tools.update_memory`.
- schema-constant inspection: derived `TOOL_REGISTRY` `update_memory` provider/validation props as quoted above.
- committed-doc: `lat.md/agent-memory.md#Updates and patches`.
