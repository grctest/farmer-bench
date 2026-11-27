# Stage 2 — Patch discipline

## Question

Are structured and legacy patch forms disjoint, and does an identical rewrite create no archive churn?

## Intended contract

`lat.md/agent-memory.md#Updates and patches:15-20`: atomic validated patches; structured and legacy forms never mix; identical rewrites create no archive entry.

## Evidence

- **Source-verified:** `src/farmbench/engine/memory.ts#parseMemoryPatch:351-447` rejects unknown fields (`:368-377`), structured + legacy mixing (`:381-394`), `confirm_delete` without a structured patch (`:415-421`), and section/value pairing (`:427-441`). `src/farmbench/tools/registry/memory.ts#update_memory.invoke:334-421` adds capacity (`MEMORY_SECTION_FULL`), reference-id (`UNKNOWN_ID`) and delete-confirmation (`CONFIRM_REQUIRED`) checks before calling `applyMemoryPatch`.
- **Source-verified:** `applyMemoryPatch:552-563,583-618` archives only when the previous value differs (`JSON.stringify` for structured entries at `:600-611`); entry dictionaries are copied (`:549-551,582`) so prior states are not aliased.
- **Runtime-probed:** first structured write `OK`; identical rewrite `{text:'v0'}` again `OK` with archive length `0` (no churn); legacy `update_memory({scratchpad:'temporary note'})` returned `OK` and set the scratchpad.

## Verdict

**Works.** Patch forms are disjoint and identical rewrites are churn-free. No finding at this stage.
