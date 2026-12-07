# Stage 6 — State validity

Confirm the post-pivot state still passes invariant checks with no partial fields.

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | invariant gate |
| Registration/availability | `runTick` default validate |
| Handler | `assertStateInvariants` (`tick.ts:116-118`); `assertDomainCapabilities` (`facade.ts:336-339`) |
| Engine mutation | none |
| Scheduler/Night caller | each phase in `endPhase` |
| Persisted state/invariants | whole-state invariants |
| Observation/alert | `HARNESS_ERROR` on failure |
| Ledger/NAV | reconciled in invariants |
| Source symbol | `src/farmbench/engine/active-domains.ts:110-118` |
| Evidence class | source-verified |

## Trace

After a pivot, the next `endPhase` runs `assertDomainCapabilities` (enabled domain must have its state, `active-domains.ts:110-118`) and `assertStateInvariants` (`tick.ts:116-118`). `domainCapabilityMap` distinguishes intentionally-absent legacy state from a misconfigured enabled domain (`active-domains.ts:48-106`), so a purchase that activated a domain without its backing state would throw rather than persist half a pivot. The purchases themselves write complete records via their engine helpers (`buyLivestock`, apiary establish, machinery purchase, land purchase).
