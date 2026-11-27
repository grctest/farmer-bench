# Step 2 — Map responsibilities

For each violating function, the body was sampled to identify coherent phases and whether each phase is pure or touches state. All proposals must keep branch order, RNG draw order and object-key insertion order.

## `engine/crop-completion.ts#applyHarvestCompletion` (1193, :1438)

- **Validation (pure):** :1450-1462 verifies `order.operation === 'harvest'`, full-field acres and `crop.id`; derives `isCoverTermination` from `cover_mix` / null yield+price.
- **Derivation (pure):** yield/moisture/quality factors, field-soil and compaction updates (conditional spreads at :1745, :2318).
- **Stochastic (pure but order-sensitive):** `uniform(seed, 'stones.damage', completedClock.day, …)` at :2448; result drives damage cost.
- **Mutation/reporting:** three `postLedgerEntry` calls at :2462, :2494, :2515 and notice/lot assembly through the tail.
- Seam: extract `deriveHarvestOutcome(...)` (pure) and `postHarvestLedger(...)` (stateful), leaving `applyHarvestCompletion` as a validator + ordered composer.

## `tools/registry/machinery.ts` `<anonymous>` (1039, :2012)

- The `hire_contractor` invoke handler: service/field resolution and "bare acres/rate" refusal at :2012-2030, service-specific quote/capacity branches through the body, contractor order + real field effect at the tail.
- Seam: a named per-service dispatcher with module-private helpers for `harvest/spray/till`, `hauling/trucking`, and `plant/drill` booking; keep the no-service refusal ahead of field checks (its comment at :2017-2023 states the owner/sync obligation).

## `tools/registry-work-order-activation.ts#activateOperationWorkOrder` (1022, :129)

- **Validation (pure, early returns):** unknown id (:158), empty machine (:169), empty operator (:172), already-scheduled status (:175), machine out of service (:184), grounded (:189), not delivered (:202), roll window (:231), capacity binding (:253), operator existence (:261).
- **Commit:** capacity reservation, order status transition, notices.
- Seam: `preflightActivation(...)` returning a discriminated `{kind:'reject', result} | {kind:'continue', …}` preserves every early-return code and their order.

## `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (950, :356)

- Action-table shaped: outside switches already exist at :76-105, :980-997, :997-1026; the core handler holds the settlement branches.
- Seam: convert the core into an ordered action table mirroring the existing switches; keep buyer standing, grade haircut and lot-movement order.

## `engine/agronomy.ts#createAgronomySystem` (885, :775) + inner `run` (877, :781)

- Outer factory assembles dependencies; inner `run` applies spray drift, field operations, crop stress and zone commits. Same split applies to `engine/livestock-tick.ts#advanceHerdForTick` (878)/`run` (828) and `engine/bees.ts#createApiarySystem` (859)/`run` (846).
- Seam: keep factories thin; extract per-domain step helpers invoked in the existing order from `run`.

## `tools/registry-work-order-planting.ts#createPlantingWorkOrder` (846, :494)

- Validation → plan derivation → commit, with the "rejected proposal must not leak `flagged`" invariant in the body. Seam mirrors the activation handler.

## `tools/livestock/registry-livestock.ts#collectLivestock` (807, :842)

- Multi-branch collection across livestock groups; split by group with a shared ordered accumulator.
