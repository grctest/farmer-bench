# Stage 2 - Patch discipline

Are structured and legacy patch forms disjoint, and does an identical rewrite create no archive churn?

**Verdict: Mostly functional - disjoint forms hold; identical-rewrite detection is key-order sensitive.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `update_memory` (`src/farmbench/tools/registry/memory.ts:416`) |
| Reachable | yes | `phase: '*'` |
| Executed | yes | `parseMemoryPatch(args)` (`memory.ts:422`) |
| Effective | yes for form disjointness | structured + legacy fields rejected (`src/farmbench/engine/memory.ts:379-421`); scratchpad standalone (`:427-433`) |
| Observable | yes | `MEMORY_SCHEMA_VIOLATION` with field/reason (`tools/registry/memory.ts:423-429`) |
| Settled/durable | yes | archive updated in returned state |
| Repeatable | yes | deterministic |

## Trace

- Structured vs legacy validation: `parseMemoryPatch` (`memory.ts:351-540`).
- Identical-rewrite check: `JSON.stringify(previousEntry) !== JSON.stringify(entry)` (`memory.ts:607-618`).
- Legacy identical check: `previousValue !== patch.value` (`memory.ts:560-568`).
- Docs: `lat.md/agent-memory.md:19`.
- Evidence class: source-verified.

## What is limited

`JSON.stringify` is key-order sensitive. Re-submitting a semantically identical entry with fields in a different order archives the old value (false churn, ME-1). The forms themselves are cleanly disjoint.
