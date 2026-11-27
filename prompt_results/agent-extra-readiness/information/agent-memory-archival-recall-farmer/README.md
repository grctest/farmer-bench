# Agent-memory-archival-recall farmer — readiness audit index

Audited the narrow information lens: **can an agent recover overwritten entries from the bounded archive, and are overflow and scratchpad clearing honest and observable?** Persona: an agent repeatedly overwriting its own notes at `--seed 1`, paging the archive, and persisting/restoring the session. No live model provider. No gate or golden file was weakened.

## Method and evidence labels

- **Source-verified** = live-caller chain traced in current `src/`.
- **Runtime-probed** = I executed `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-info bun /tmp/opencode/fb-probes/probe-info.ts` (seed-1 dispatcher `createRun` → `createSession` → `invokeTool`), output `/tmp/opencode/fb-probes/out-info.json`.

## Stage documents

1. [Archival recall](01-archival-recall.md)
2. [Patch discipline](02-patch-discipline.md)
3. [Observable overflow](03-observable-overflow.md)
4. [Scratchpad lifecycle](04-scratchpad-lifecycle.md)
5. [Persistence](05-persistence.md)

## Verdict

**MOSTLY WORKS with two honest-reporting gaps.** The archive is bounded, pageable, filterable, and its overflow count is surfaced; identical rewrites create no churn and structured/legacy patches are disjoint. The normalized `memory_snapshot` table is write-only (restoration reads `state_json`), and memory state is not validated by the fail-fast hub. See [findings-and-fixes.md](findings-and-fixes.md).

Top three findings:
1. **Medium** — `persistTasksAndMemory` INSERTs `memory_json` but no code SELECTs it; archive survives only via `state_json`.
2. **Medium** — no memory validator in `state/invariants*`; a corrupted archive/overflow count passes `assertStateInvariants` on persisted read.
3. **Low** — scratchpad archive stamps use the day it is cleared, not the day the note was written.

## Documentation grounding

All non-test `lat.md/*.md` plus root `README.md` read. Anchors: `lat.md/agent-memory.md#Archival:27-33`, `#Updates and patches:15-20`, `#Scratchpad lifecycle:21-26`, `lat.md/engine-support.md#Memory and physics`.
