# Stage 2: Read survival

Do observation/read tools still return state during Night?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_*` tools, `readOnly` tools |
| Reachable | Yes | Any phase |
| Executed | Yes | Night gate exempts read-only |
| Effective | Yes | Handler runs, state returned |
| Observable | Yes | Envelope data |
| Settled | n/a | Read-only |
| Repeatable | Yes | Pure projections |

## Trace

- Classification: `isReadOnlyTool` returns true for `readOnly === true` or a `get_*` prefix,
  unless `readOnly === false` (`src/farmbench/tools/registry-types.ts:128-131`).
- Night gate: `!rejectionRead` is required to reject; reads set `rejectionRead = true`, so they
  are skipped by the gate (`src/farmbench/runner/dispatcher.ts:1105,1153-1173`).
- Paid `get_*` mutations: an explicit `readOnly: false` keeps them gated (comment at
  `registry-types.ts:123-127`), so "read" is not a blanket bypass.
- Source symbol: `isReadOnlyTool` (`registry-types.ts:128`), night gate
  (`dispatcher.ts:1153`).
- Evidence class: source-verified.

## Verdict

Functional. Reads survive Night, and the read-only classification is not spoofable by name alone.
