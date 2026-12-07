# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that domains grow
while the tick-system set never changes, or is the capability check cosmetic?

**Verdict: Partially functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_observation`, activation tools, `end_phase` |
| Registration/availability | All live |
| Handler | `buildObservation`, `createStandardSystems`, `assertDomainCapabilities` |
| Engine mutation | Enterprise tools mutate state; tick assembly does not read domains |
| Scheduler/Night caller | `endPhase` night close runs `assertDomainCapabilities` |
| Persisted state/invariants | Domain evidence persists in enterprise state; capability check persists nothing |
| Observation/alert | Domains and system names are both observable; capability report is incomplete |
| Ledger/NAV | Activation purchases settle through their own ledger paths |
| Source symbol | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` |
| Evidence class | source-verified; runtime not re-probed |

## What works

- The domain-growth and tick-set-invariance evidence is directly observable:
  the agent can read `domains` and `systems` from the same observation before
  and after an activation, and the system-set assertion guards every tick.
- The capability report distinguishes absent state from enabled state in its
  notes, so it is useful as a readout even though it cannot fail.

## What is broken or missing

- The capability check cannot produce a failure, so a fixed-seed year would
  never surface a capability error; it is cosmetic enforcement.
- No runtime probe was run: the claim that a 365-day fixed-seed season keeps the
  tick set fixed is source-verified, not observed.

## Fix

See stage 3 / F01-1. Add an independent capability predicate plus a negative
test, then an authorized fixed-seed run can confirm the gate actually fires.
