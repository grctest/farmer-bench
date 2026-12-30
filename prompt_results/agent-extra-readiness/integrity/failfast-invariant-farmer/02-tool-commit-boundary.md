# Tool commit boundary

## Scope

Does each mutating tool commit through a path that invokes the hub, and does the agent observe rejection on invalid input?

## What works

- **One commit choke point.** `src/farmbench/runner/dispatcher.ts#invokeToolCore` runs the handler, then at lines 1658-1677 calls
  - `assertStateInvariants(nextState)` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`) whenever the tool is mutating or the returned state differs, and
  - `assertNoCatalogReferences(nextState, session.run.catalog)`.
  A failure produces a rejected envelope with `code: 'VALIDATION_ERROR'`, `data.reason: 'INVARIANT_VIOLATION'` and the hub message, and returns **before** assigning `session.run` — the previous committed state stays live.
- **Invalid input is rejected before the handler runs.** `validateToolArgs` (`runner/tool-validation.ts`) rejects bad shapes with a structured issue list; `invokeToolCore` also guards phase, bankruptcy, round budgets, dry-run and duplicate/locked calls (see `lat.md/tools.md#Dispatcher sessions`).
- **Probe evidence (seed 1, P2):**
  - `fertilise_field` with missing/invalid arguments -> `VALIDATION_ERROR`, `stateHashBefore === stateHashAfter` (`unchanged: true`).
  - Corrupted `finance.cashCents` + `end_phase` -> `VALIDATION_ERROR`, `reason: "INVARIANT_VIOLATION"`, `message: "ledger cash must equal the finance cash balance"`, state not committed.
  - Corrupted `field.weedSeedbank = 7` + `end_phase` -> `VALIDATION_ERROR`, `reason: "INVARIANT_VIOLATION"`, `message: "weed seedbank on F-001 is out of bounds"`, state not committed.
- **Independent double check exists in one tool.** `tools/registry/machinery-repair.ts:463` calls `assertStateInvariants` itself on its returned state in addition to the dispatcher gate.
- **Dry-run previews never commit.** `src/farmbench/tools/dry-run.ts#invokeDryRun` clones state and returns the original; the dispatcher still runs the hub on the returned (unchanged) state because the tool is non-read-only.

## What is broken or missing for an AI agent

- **Read-only calls skip the hub when state is unchanged (F3).** `dispatcher.ts:1658` is `if (!isReadOnlyTool(tool) || nextState !== session.run.state)`. P2 shows `get_observation` returning `OK` against a corrupted in-memory state. Normally a corrupt state cannot enter a session because `parseSnapshotRow` validates on read, but a buggy read-only handler or in-memory mutation would be served unchecked.
- **Invariant rejection is flattened into `VALIDATION_ERROR`.** The agent sees only a free-text `message`, not the failing domain from `stateInvariantVerdicts`; an agent might misread a harness/data fault as a bad argument. The error taxonomy (`lat.md/error-model.md`) describes harness faults separately, so this is a classification gap.
- **Handler errors are classified after the fact.** Exceptions thrown inside a tool handler become `VALIDATION_ERROR` or `HARNESS_ERROR` via `classifyToolError`, while the hub check only covers the returned state; a handler that mutates its input object in place before throwing is not reverted (the dispatcher never assigns `session.run`, but the object reference could be shared). This is an edge risk, not observed in the seed-1 probes.

## Fix

- Replace the skip condition in `src/farmbench/runner/dispatcher.ts:1658` with a hub check on every tool result, or at minimum validate on the first read after any phase change / whenever the session enters from a persisted state (`createSession`).
- In the rejection branch at `dispatcher.ts:1666-1677`, add `domain` and `verdicts` from `stateInvariantVerdicts(state)` and consider a dedicated code (e.g. `INVARIANT_VIOLATION`) so the agent can distinguish data/hub failure from argument error.
- Call `assertStateInvariants` on a deep-cloned snapshot of the returned state if handlers are allowed to mutate inputs.

## Status

- Evidence: `source-verified`, `runtime-probed` (P2), `lat.md/invariants.md#Invariant hub`, `lat.md/error-model.md`.
- Outcome: **pass for mutating commits; skip-risk for read-only calls (F3)**.
