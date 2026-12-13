# Stage 3 - Gate checks

Source-only: no probe. Claims **source-verified**.

Path: `spray_field` (`field-work.ts:369`) -> `createSprayWorkOrder` (`registry-work-orders.ts:1790`) -> `sprayLegalContextWithBuffer` -> `checkZoneSprayBlocks`/`checkStandardSprayBlocks` (`work-order-label-checks.ts`) -> `checkApplicationLabel`/`applicationViolationReasons` (`application-constraints.ts`) -> `applySprayLabelChecks`.

| Check | Source-verified behaviour |
| --- | --- |
| Pure checker | `checkApplicationLabel` returns the **first** refusal in a fixed order (wind, drift, inversion, rainfast, temperature, max rate, annual rate, RUP, stage cut-off, unlabeled crop, stage window, plant-back, pollinator, buffer, PHI, REI). `applicationViolationReasons` returns the full list. |
| Public booking policy | A block is any reason in `BLOCKING_LABEL_REASONS` (PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED) plus, when strict, `STRICT_BLOCKING_LABEL_REASONS`. `LABEL_VIOLATION` is returned before the order is created, with per-zone or whole-field `blocks`. |
| Strict default | `strictLabelPolicy` returns true when no policy is configured (LA-2), and no engine path sets `runConfig.labelPolicy`, so the strict set applies on every booking. |
| Priced cuts | Non-blocking reasons are recorded as violations and warnings by `applySprayLabelChecks` (`recordViolation` per mapped kind, `under_rate` below 85% of max) and the order is created and activated. |
| Caller numeric inputs | `bufferM` (and `strict`) from the caller; `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM` derived-first with caller fallback (LA-1). |
| Non-destructive rejection | Refusals return the original state. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective partial, Observable pass (warnings returned), Settled n/a, Repeatable pass.

Stage verdict: **partially functional** - the gate is real, but its effective strictness and its caller-controlled buffer do not match the published policy.
