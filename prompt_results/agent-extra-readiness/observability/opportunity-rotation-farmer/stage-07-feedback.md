# Stage 7 — Feedback

**Claim under test:** after acting, does the opportunity feed update to reflect the new state?

**Source-verified.** `buildObservation` is a pure function of `FarmState` + `ObservationOptions` and is rebuilt per provider round (`lat.md/tools.md#Observations`: "The provider loop rebuilds this view per round"; `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` re-applies observability). `opportunityRelevance` (`src/farmbench/engine/profit-opportunities.ts`, lines 650–767) reads live state such as inventory lots, owned parcels, active policies, export meters and direct-sale seams. Therefore a settled action that changes any of those inputs re-orders or removes the lever on the next observation.

**Runtime-probed.** The pivot mutation (adding a pond) played the role of a state change and produced a different 8-slot slice, including `pond` and dropping `soil_test`. No post-action dispatcher round was executed; this is a state-change probe, not a settlement probe.

**Verdict:** PASS — feed is state-derived and re-sliced each round (source-verified + state-change probe).
