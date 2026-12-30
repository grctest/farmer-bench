# 2. Patch discipline

## Scope

Are structured and legacy patch forms disjoint, and does an identical rewrite
create no archive churn?

Contract: `lat.md/agent-memory.md#Updates and patches`.

## What the contract says

- `parseMemoryPatch` accepts either a structured `patch` (section → entryId →
  entry, `null` deletes) plus optional `confirm_delete`, or legacy
  `section`/`value`, `deleteSection` or `scratchpad` — never a mixture
  (`src/farmbench/engine/memory.ts#parseMemoryPatch`).
- `applyMemoryPatch` archives overwritten/deleted values and detects equal
  structured content with `JSON.stringify`, so an identical rewrite does not
  churn the archive (`src/farmbench/engine/memory.ts#applyMemoryPatch`).

## What actually happens (seed 1)

`probes/probe-01-archive-recall-and-patch.seed1.ts`:

| Behaviour | Observed |
|---|---|
| Legacy `plans` A→B | archived `plan A`, `reason: overwritten`, stamp day 1 |
| Legacy rewrite of `plan B` | `OK`, archive length unchanged (`churned: false`) |
| Structured `plans.p1` alpha→beta | archived alpha with `entryId: p1` |
| Structured identical rewrite | `OK`, no archive change (`churned: false`) |
| Structured delete (`p1: null`) | archived beta, `reason: deleted` |
| `patch` + `section`/`value` mixed | `MEMORY_SCHEMA_VIOLATION` — "structured patches cannot be combined with legacy fields" |

So the parser's disjointness and the no-churn rule both hold.

## What is unreachable for an agent

The following documented legacy/confirmation inputs are rejected by the
dispatcher's validation schema with `VALIDATION_ERROR`
(`must NOT have additional properties`), before `parseMemoryPatch` runs:

| Call through `invokeTool` | Result |
|---|---|
| `update_memory { deleteSection: 'notes' }` | `VALIDATION_ERROR` |
| `update_memory { scratchpad: 'x' }` | `VALIDATION_ERROR` |
| `update_memory { patch: {...}, confirm_delete: true }` | `VALIDATION_ERROR` resting on `confirm_delete` |

`probes/probe-05-confirm-delete-deadend.seed1.ts` shows the dead end for a bulk
delete:

- Deleting four `notes` entries at once returns `CONFIRM_REQUIRED` listing the
  four deletions.
- Retrying with `confirm_delete: true` returns `VALIDATION_ERROR`, so the
  delete never completes and the entries remain.

The handler itself accepts these shapes when called directly
(`findTool('update_memory').invoke` returns `OK` for `deleteSection` and
`scratchpad` in `probe-01`).

Root cause:

- For mutating tools the dispatcher uses `validationSchemaFor(tool.domain, true)`
  (`src/farmbench/tools/registry.ts#validationSchemaFor`) built from
  `VALIDATION_ARG_KEYS`. That list includes generic `section`, `value`, `patch`
  but not `deleteSection`, `scratchpad` or `confirm_delete`.
- `update_memory` advertises no explicit `inputSchema`
  (`src/farmbench/tools/registry/memory.ts#memoryToolEntries`), so its
  provider-facing schema omits those keys too.

## Status

- Evidence: `source-verified` + `dispatcher-probed` (`probe-01`, `probe-05`).
- Outcome: **Partially broken** — engine patch discipline (disjoint forms,
  no-churn) is correct; three documented legacy/confirmation inputs cannot be
  reached through the dispatcher.
- Fix: see F2 in [findings-and-fixes.md](findings-and-fixes.md).
