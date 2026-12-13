# Stage 3 — Observation build

Is `buildObservation` derived from canonical state with fidelity applied only at the
presentation layer?

**Yes, structurally.**

- `engine/observe.ts#buildObservation(state, options)` takes a `FarmState` and an
  `ObservationOptions` that has no fidelity field: `includeYesterday`, `transcript`,
  `navCents`, `rounds`, `seed`, `systemNames` (`engine/observe.ts:2891-2905`). The
  `Observation.observability` field exists only as metadata "present when a
  partial-observability level transformed this view" (`engine/observe.ts:2878-2884`) and is
  never populated by the engine.
- `engine/observe.ts` imports no runner or observability module (verified by import scan),
  which is also enforced by the architecture layer table: the engine denylist includes
  `observe` for state transitions and the runner sits above the engine
  (`lat.md/architecture.md#Module layers`).
- The transform runs strictly after the observation is built, in the prompt and dispatcher
  paths (see 02-prompt-view.md), and the transformed value is never fed back.

The provider loop rebuilds the observation per round and trims it to the discovered
context window (`providers/session.ts#runProviderDay`), so fidelity is re-applied per
round to a fresh canonical view.

## Presentation-layer details that matter

- `applyObservability`'s `missing` branch recomputes `fieldCount`, `workOrderIds`,
  `workOrderCount` and `noticeCount`, but not `noticesDropped`, `actionableNotices`,
  `settlementBasis.persistedIds`, `advisoryProjection.herdIds/fieldIds` or
  `advisoryProjection.forecastFieldIds` (`runner/observability.ts:242-274`). Those fields
  can still reference records the agent can no longer see. This is a consistency defect in
  the view (F6), not a state leak.
- `noisy` transforms only field soil water/temperature/GDD and herd health/feed reserve
  (`transformFields`, `transformHerds`), leaving every other number exact. That is the
  documented slice (`lat.md/providers.md#Fidelity and perturbation`), but it means
  "noisy" is a partial view, not a global measurement model.

**Runtime not re-probed.**
