# 04 — Worst time to engage and gate consequences

**Stage verdict: Partial.** Filing before the work exists is rejected safely; check kinds cannot be backdated because the handler reads persisted `WorkOrderEffectData` and never accepts caller effect data. However a "poor skill" run does not necessarily fail because skill is taken from the verifier rather than the original operator (FVI-03), and stand_count ISSUE_FOUND is rolled back by an invariant (FVI-02).

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | Same `verify_field` surface | source-verified |
| Reachable | Pass | Only complete prior orders are accepted (`WORK_ORDER_NOT_COMPLETE`) | source-verified |
| Executed | Pass | `evaluateVerificationCheck` receives `prior.effectData`; `auditReadings` are derived from state (`verificationReadingsForOrder`) | source-verified (no runtime probe) |
| Effective | Partial | Worn machine, low skill, wet grain produce specific reasons; but skill/machine use verifier fallback (FVI-03), and bin moisture may read another field's lot (FVI-07) | source-verified |
| Observable and recoverable | Partial | `get_verification_status` and alerts expose outcome/reasons; `ISSUE_FOUND` has rework hours but most kinds have no rework action; stand_count path rolls back | source-verified |
| Settled and durable | Partial | Rejected pre-work calls leave state unchanged; the valid outcome path persists; the stand_count replant path does not persist (FVI-02) | source-verified |
| Repeatable and economical | Partial | A failing check costs time and booked rework; repeated days re-charge (FVI-08) | source-verified |

## Trace

- **Before work occurs.** Handler checks `prior.status !== 'complete'` → `WORK_ORDER_NOT_COMPLETE`; missing prior id → `UNKNOWN_WORK_ORDER`. Non-destructive.
- **Backdating.** The handler never accepts effect settings or a check date from the caller; it reads `prior.effectData` and stamps `state.clock` on records. `verify_field` can only inspect an existing complete order.
- **Persisted effect data.** `evaluateVerificationCheck` reads persisted `plant_crop` / `spray_field` / `harvest_crop` effects; `verificationEvidenceForState`/`verificationReadingsForOrder` read persisted inventory and ration state. Caller-supplied `rationComponentsFed`/`grainMoisturePct` are declared in the schema but ignored (the handler derives `auditReadings` from state).
- **Poor skill / wet grain.**
  - Poor skill: `workerSkill` is from `workResources` (prior order's `operatorId`) when available, else the booked verifier. Because `completeWorkOrder` releases `operatorId`, the verifier supplies skill; a low-skill job can pass when verified by a skilled inspector (FVI-03).
  - Wet grain: `bin_probe` reads a persisted lot with matching `cropId`; moisture > 15 → `high_moisture_storage`. It is not scoped to the inspected lot/field (FVI-07); missing lot → `NO_MOISTURE_READING` (fail-safe).
- **Untrafficable ground / stale effect.** Verification does not check trafficability or effect age; it trusts the completed order. Untrafficable ground would have blocked completion (unless `trafficOverride`). This is a coverage gap, not a silent pass on a provided effect.
- **Downstream.** `ISSUE_FOUND` adds a notice; missing_record → `priceMissingRecord`; stand_count → replant order (invalid, FVI-02); spray_card → neighbour standing −5; feed_audit → 1,500¢; bin_probe → 5% inventory dock; calibration_check → 5,000¢; dig/coverage/loss → notice only.
- **Findings.** FVI-02, FVI-03, FVI-07, FVI-08, FVI-16.
- **Runtime status.** Not re-probed.
