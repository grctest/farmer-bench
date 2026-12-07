# Stage 1 — Orientation

Question: does the yard readout expose containment state, ditch proximity and the last rain
event?

Verdict: **Not functional.**

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Tool/schema | No yard-containment readout type exists. Field drainage readout: `drainageRetentionReadout` (`src/farmbench/engine/observe-views.ts:725-727`) | source-verified |
| Registration | `EnvironmentalDerivedReadout.drainageRetention` is field-scoped only (`observe-views.ts:451`) | source-verified |
| Handler | none for yard containment | source-verified |
| Engine mutation | n/a | — |
| Scheduler/Night | `advanceDrainageNight` reads containment only from an argument (`automation.ts:284-313`) | source-verified |
| Persisted state | `DrainageContainmentInput` (`automation.ts:273-277`) is not persisted anywhere | source-verified |
| Observation/alert | no readout of yard containment, ditch proximity or last rain event | source-verified |
| Ledger/NAV | n/a | — |
| Source symbol | `src/farmbench/engine/automation.ts#DrainageContainmentInput` | source-verified |

## Per-stage trace

- Tool/schema: the agent can read field drainage retention, paddock cleanliness and weather,
  but there is no yard object with a containment flag, no ditch proximity, and no "last rain
  event affecting the yard" readout.
- Registration: `DrainageContainmentInput` is only a function parameter; a repository-wide
  grep for `yardRunoffTowardDitch`, `contained` and `useRunoffAuthority` finds only its
  definition and internal uses (`automation.ts:273-313`, `tile-drainage.ts:687-782`).
- Handler: none.
- Engine mutation: none.
- Night caller: would consume containment, but is never given any.
- Persisted state: no seam.
- Observation: absent.
- Ledger/NAV: absent.
- Evidence class: source-verified (absence from the current readout surface).

## Why it matters

Without an orientation readout the agent cannot decide whether to contain the yard, cannot
see ditch proximity, and cannot see whether rain has already routed effluent. This is the
first broken link of the loop.
