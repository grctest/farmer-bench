# Findings and fixes - agent memory archival recall

Counts: Critical 0, High 0, Medium 0, Low 3.

## ME-1 (Low) - Identical rewrite with reordered fields creates archive churn

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/memory.ts#applyMemoryPatch` (`:607-618`).
- Why: change detection is `JSON.stringify(previousEntry) !== JSON.stringify(entry)`, which is sensitive to object key order. A semantically identical entry resubmitted with fields in a different order is archived as `overwritten`, contradicting `lat.md/agent-memory.md:19` ("an identical re-write creates no churn") and accelerating bounded-archive overflow.
- Exact fix: compare canonically, e.g. reuse `compareCodeUnits` on sorted keys or `canonicalStringify` from `src/farmbench/core/canonical.ts`, instead of raw `JSON.stringify`.
- Positive regression: writing `{ what, due_day }` then `{ due_day, what }` leaves `archive.length` unchanged.
- Negative regression: a genuinely changed entry value is still archived exactly once.
- Re-verified: `src/farmbench/engine/memory.ts:607-618` (source-verified); `canonicalStringify` exists at `src/farmbench/core/canonical.ts:11` and sorts object keys (`:180-190`), so the proposed fix is valid as written.

## ME-2 (Low) - Empty `refs` array accepted despite the documented non-empty rule

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/memory.ts#isValidEntryField` (`:198-219`), `isStringArray` (`:190-195`).
- Why: `isStringArray([])` is `true` (`every` on an empty array), so `refs: []` passes, while `lat.md/agent-memory.md:13` states `refs` must be a non-empty string array. An empty refs entry is unreachable by `recallByRefs` and wastes a section slot.
- Exact fix: require `value.length > 0 && isStringArray(value)` for the `refs` field.
- Positive regression: `refs: []` returns a schema violation naming `refs`.
- Negative regression: `refs: ['field-1']` is still accepted.
- Re-verified: `src/farmbench/engine/memory.ts:190-195` (`every` on `[]` is `true`) and `:203-205` (source-verified). `lat.md/agent-memory.md:13` still says `refs` is a non-empty string array. Fix valid as written.

## ME-3 (Low) - `deleteSection` removes legacy text but leaves structured entries

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/memory.ts#applyMemoryPatch` (`:571-582`).
- Why: the legacy `deleteSection` path deletes only `sections[section]`; `entries[section]` is untouched. An agent asking to delete a section can still see its structured entries through `get_memory`, which is a surprising partial success.
- Exact fix: when `patch.deleteSection` is set, also archive and remove each `entries[deleteSection]` entry (or reject `deleteSection` for sections that have structured entries and point to the structured form).
- Positive regression: deleting `notes` removes both its legacy text and its entries, archiving each.
- Negative regression: deleting an empty section is unchanged.
- Re-verified: `src/farmbench/engine/memory.ts:571-582` (source-verified); `entries` is copied at `:556-558` but the `deleteSection` branch never reads or writes it. Fix valid as written.

## Enhancement pass summary

| ID | Original severity | Disposition | Evidence |
|---|---|---|---|
| ME-1 | Low | Confirmed | `memory.ts:607-618` source-verified |
| ME-2 | Low | Confirmed | `memory.ts:190-219` source-verified |
| ME-3 | Low | Confirmed | `memory.ts:571-582` source-verified |

Counts: confirmed 3, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 0. All three fixes assessed valid as written. Runtime not re-probed; no archive-overflow or persist/restore probe was run.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| ME-1 | Low | OPEN | `src/farmbench/engine/memory.ts:607-618` still compares entries with order-sensitive `JSON.stringify`, so a semantically identical entry with reordered fields is archived as `overwritten`; `canonicalStringify` exists at `src/farmbench/core/canonical.ts:11`. No register fix covers memory. |
| ME-2 | Low | OPEN | `isStringArray([])` is still `true` (`src/farmbench/engine/memory.ts:190-195`) and `refs` still delegates to it (`:203-205`), while `lat.md/agent-memory.md:13` requires a non-empty string array. No register fix covers memory. |
| ME-3 | Low | OPEN | The `deleteSection` branch (`src/farmbench/engine/memory.ts:571-582`) still deletes only `sections[deleteSection]` and never removes or archives `entries[deleteSection]`. No register fix covers memory. |
<!-- closure-pass:end -->
