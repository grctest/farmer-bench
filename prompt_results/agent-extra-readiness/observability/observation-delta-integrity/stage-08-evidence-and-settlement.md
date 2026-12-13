# Stage 8 - Evidence and settlement

Does the probe show only real movements reaching the agent's view, or is the
delta cosmetic/unwired?

No fixed-seed probe was run: the batch rules forbid dispatcher probes and
source-only audits must not run the app. All runtime statements are *not
re-probed*.

## What the source supports

- **Not cosmetic/unwired**: `observationDelta` is exported publicly
  (`src/farmbench/public/engine-core.ts:113`, `src/farmbench/public/engine.ts:652`)
  and called by the dispatcher for `get_observation({mode:'delta'})`
  (`src/farmbench/runner/dispatcher-transcript.ts:97`). The prompt's suspicion
  that it is reached only from tests does not match the source.
- **Deterministic and pure**: the function derives everything from the two
  observations and returns a new object; it posts nothing and mutates neither.
- **Real movements**: work-order counts and `changes.workOrders` share one
  filtered list; finance deltas are exact subtractions of state-derived fields.
- **Counter-evidence for "only real movements"**: notice counts come from the
  uncapped list while notice changes come from the capped slice (OD-02), and
  the delta is computed on fidelity-projected observations, so view noise is
  reported as changes (OD-03).

## Verdict

**The delta is live and not cosmetic, but the "only real changes" guarantee is
not fully met under the notice cap or non-full fidelity.**
