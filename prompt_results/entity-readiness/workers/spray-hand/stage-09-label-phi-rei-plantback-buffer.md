# Stage 9 - Label, PHI, REI, plant-back and buffer gates

Stage verdict: **Partially functional**.

The label engine covers rate, PHI, REI, plant-back, buffer, pollinator, stage, wind, inversion, rainfast and temperature, and the legal-mirror cuts hard-block at booking while PHI is priced again at harvest. The buffer leg is caller-overridable.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Full checker | [[src/farmbench/engine/application-constraints.ts#checkApplicationLabel]] (521-640): first refusal over the full reason set.
| Hard blocks | `LEGAL_MIRROR_LABEL_REASONS` (PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED) and `COMPLIANCE_CRITICAL_LABEL_REASONS` (POLLINATOR, MAX_RATE, RUP_UNCERTIFIED, INVERSION) at 149-170; strict adds wind/drift/rainfast/stage/annual rate (174-186; `sprayLabelPolicy` 189-211).
| Booking gate | `checkStandardSprayBlocks` -> `LABEL_VIOLATION` (work-order-label-checks.ts:514-530; registry-work-orders.ts:2036-2085).
| Persisted facts | Plant-back and REI come from persisted field stamps (`plantBackAppliedYear/Day`, `rei.untilTick`) preferred over caller values (work-order-planning.ts:480-535).
| PHI at harvest | Harvest inside the PHI downgrades the lot and records a violation (crop-completion-harvest.ts:643-665).
| Buffer | `bufferMet(distanceToSensitiveM, label.bufferM)` (335-349); `bufferM` is caller-supplied and replaces the label value (work-order-planning.ts:536; work-order-label-checks.ts:462-470).

## Findings

- **SPRAY-01 (High)** - caller `bufferM` can zero the buffer block.
- **SPRAY-04 (Low)** - `rateLPerAcre` is passed as `rateLbPerAcre` while the label ceiling is published in L/ac.
- **SPRAY-05 (Low)** - `lat.md/scheduler.md` says caller numeric values take precedence; the code prefers derived values.
