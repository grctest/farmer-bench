# Stage 6 — Round trip

Does an identical tool call at low fidelity mutate exactly the same canonical state as at
high fidelity?

**Yes for every tool handler**, by construction:

- `ToolInvocationContext` has no observability field (`tools/registry-types.ts:45-54`), so a
  handler cannot read the level.
- `session.observability` is only read by `runner/dispatcher-transcript.ts` (projection) and
  `providers/prompt.ts` (prompt rendering); no engine system or handler reads it
  (verified by source scan).
- Projection happens after `invokeToolCore` returns and only on the returned `data`
  (`runner/dispatcher.ts:969-980`); the committed state comes from the handler's replacement
  `FarmState`, which is untouched by projection.
- `invokeBatch` rolls back state and transcript together on failure
  (`runner/dispatcher.ts#invokeBatch`), independent of fidelity.

## Caveats

- Canonical state *does* differ across levels in `runConfig.observability` and the
  observability profile percentages (see 01-canonical-baseline.md). A round-trip comparison
  must exclude `runConfig` or normalize it, otherwise it will report a false difference.
- The *decision* made by the agent can differ because its view differs; that is the point of
  fidelity. The lens asks only whether the same call produces the same mutation, which is
  true.
- `get_advice` charges cash and is not projected (F5), so at every level it both mutates
  identically and returns identical truth; that is a fidelity hole, not a round-trip hole.

## Evidence gap (F4)

No test or evidence artifact compares canonical state after an identical scripted call
sequence at each level. `tests/unit/runner/agent-surface.test.ts:171-210` only checks
determinism of the transform and that `noisy` changes a field value; it never hashes state
across levels. Without a runtime probe this audit can only prove the property from the call
graph above; it cannot show a recorded cross-level equality.

**Runtime not re-probed.**
