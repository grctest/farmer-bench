# Stage 6: Alias probe

Can a mutation slip through under an aliased tool name or argument variant?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Aliases accepted by tools |
| Reachable | Yes | Same dispatch entry |
| Executed | Yes | Gate keys on resolved tool |
| Effective | Yes | No bypass found |
| Observable | Yes | Rejection envelope |
| Settled | Yes | No commit |
| Repeatable | Yes | Deterministic |

## Trace

- Tool-name resolution: `findTool(name)` (`src/farmbench/runner/dispatcher.ts:1059`) resolves the
  registered definition before the Night gate; the gate uses that tool's metadata
  (`rejectionRead`, `phase`), so a name alias cannot carry different read-only metadata into
  the same underlying action.
- Argument aliases: `normalizeToolArgKeys` runs after the Night gate
  (`dispatcher.ts:1272`); aliases such as `wakeInDays`/`wake_in_days` change argument parsing,
  not the tool identity or its mutation class, so they cannot flip `rejectionRead`.
- Explicitly false read-only: a paid `get_*` has `readOnly: false` and stays gated
  (`registry-types.ts:128-131`).
- Source symbol: `findTool` (`dispatcher.ts:1059`), night gate (`dispatcher.ts:1153`).
- Evidence class: source-verified.

## Verdict

Functional. No argument-alias or tool-name path was found that changes the gate decision;
argument normalization happens after the gate by design.
