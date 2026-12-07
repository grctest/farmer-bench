# Stage 6 — Label gates

Trace `spray_field` label checks (rate/crop/stage/drift/buffer/wind/REI/PHI/plant-back/
resistance), blocking reasons, advisory priced violations, reservation, activation,
completion, and sale/harvest outlet parity.

## Tools

- `spray_field` → `src/farmbench/tools/registry/field-work.ts:349-448`
- Creation gate → `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`
- Label authority → `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`,
  `#applicationViolationReasons`
- Blocking taxonomy → `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`,
  `#isBlockingLabelReason`, `#checkZoneSprayBlocks`, `#checkStandardSprayBlocks`
- Resistance → `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `spray_field` single entry (order 15, phase `M/A/E`) | source-verified |
| Reachable | requires inventory, machine, operator certs; work-window and drift checks first | source-verified |
| Executed | `createSprayWorkOrder` validates rate/stage/plant-back/zones then books/queues | source-verified |
| Effective | Settlement mutates weed seedbank, damage, carryover, REI, plant-back stamps | source-verified |
| Observable | Specific codes: `LABEL_VIOLATION` with per-reason `blocks`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `SPRAYER_SETUP_OUT_OF_BOUNDS`, `TANK_MIX_*` | source-verified |
| Settled/durable | Spray effect persisted on order; PHI/plant-back stamps on field | source-verified |
| Repeatable | Duplicate-window refusal; resistance threshold refusal | source-verified |

## Trace

- **Rate hard block:** `field-work.ts:406-421` refuses `LABEL_RATE_EXCEEDED` above catalog max.
- **Legal-mirror blocks:** `checkStandardSprayBlocks`/`checkZoneSprayBlocks` refuse
  PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED (plus strict additions) at
  `registry-work-orders.ts:2040-2084`. Only current blocking reasons refuse
  (`isBlockingLabelReason`, `work-order-label-checks.ts:305-313`).
- **Advisory cuts:** other reasons are recorded as violations exactly once per reason via
  `applySprayLabelChecks` (`work-order-label-checks.ts:194-213`).
- **Plant-back authority:** `checkZoneSprayBlocks` derives elapsed days from persisted
  `plantBackAppliedDay/Year` so a caller cannot erase an active interval
  (`work-order-label-checks.ts:440-462`).
- **Inventory reservation:** insufficient inventory returns `QUEUED` with
  `enablingTool: order_input` (`registry-work-orders.ts:1998-2012`).
- **Expired stock:** blocked unless `expiredStockOverride` (`:2013-2026`).
- **Sale/harvest parity:** PHI stamps read by harvest/sale gates
  (`crop-completion-harvest.ts:652,894`).

## Assessment

**Functional (source).** Rate, stage, plant-back, buffer, PHI/REI and zone blocks are
enforced from persisted field state; advisory cuts are priced, not silently dropped;
rejections are typed and non-destructive. Runtime success is not claimed (not re-probed).
