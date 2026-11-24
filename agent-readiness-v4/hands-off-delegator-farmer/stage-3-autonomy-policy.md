# Stage 3 — Autonomy policy (hands-off delegation, v4)

The review threshold still gates critical auto-verification in both directions; the read-back gap remains.

**Works.** `setAutonomyPolicy` (`src/farmbench/engine/worker-performance.ts:188-195`) validates foreman authority and persists `reviewThreshold`/`autoVerify`; `advanceDelegationNight` and `taskReviewScore` (`:78-94`) use the floor so a high threshold fails critical work closed and a zero floor auto-verifies. `delegationQuality` now correctly discounts auto-verified work to 0.6 (HD-1 FIXED).

**Still broken (HD-2).** No `get_autonomy_policy` read tool exists and `CrewReadinessObservation` (`src/farmbench/engine/observe.ts:236-252,768-788`) carries no autonomy fields. A dropped or overwritten setting is invisible until Night.
