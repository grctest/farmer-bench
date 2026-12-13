# Stage 2 — Patch discipline

Are structured and legacy patch forms disjoint, and does an identical rewrite create no
archive churn?

## Disjointness: yes

`parseMemoryPatch` (`engine/memory.ts:349-540`) accepts exactly one shape:

- structured: `patch` (section → entryId → entry|null) plus optional boolean
  `confirm_delete`; it rejects any combination with `section`, `value`, `deleteSection` or
  `scratchpad` (`381-394`);
- legacy: `section` + `value` together, or `deleteSection`, or standalone `scratchpad`
  (`423-454`); `confirm_delete` without `patch` is rejected (`415-421`).

Unknown fields, half-pairs, mixed updates/deletes and over-cap values are rejected with a
typed `{field, reason}` (`memory.ts:351-540`), surfaced as `MEMORY_SCHEMA_VIOLATION`
(`tools/registry/memory.ts:421-429`).

## No-churn on identical rewrite: yes for exact equality

- Legacy section: archives only when `previousValue !== patch.value`
  (`memory.ts:559-570`).
- Structured entry: archives only when
  `JSON.stringify(previousEntry) !== JSON.stringify(entry)` (`memory.ts:607-618`).

## Defect

`JSON.stringify` is **key-order sensitive**. `parseMemoryEntry` builds the entry by
iterating `Object.entries(input)` (`memory.ts:257-267`), so the same semantic entry sent as
`{text, due_day}` on one day and `{due_day, text}` on another serializes differently and is
archived as an "overwrite" even though nothing changed. The archive then fills with false
churn, which can push real history out through the 1,000-entry cap. See M4.

**Fix:** compare with a canonical key-order-independent hash
(`canonicalHash(previousEntry) !== canonicalHash(entry)`, the project's own canonical
contract) or sort keys before stringifying. Add a unit test that the two key orders do not
append an archive entry.

## Other observations

- `applyMemoryPatch` copies section dictionaries before mutation, so previous `MemoryState`
  objects are not aliased (`memory.ts:548-558`, `589`), matching the doc.
- The 50-entry section cap is enforced by the `update_memory` tool (`memory.ts:443-469`)
  and by `assertMemoryState` (`engine/state/invariants.ts:307-310`), not by
  `applyMemoryPatch` itself; a direct public-engine caller could exceed it until the next
  invariant check.

**Runtime not re-probed.**
