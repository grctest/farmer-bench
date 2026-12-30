# 04 — Application

Order lime with `order_input`, then create a lime work order with `apply_lime`,
which must bind an owned lime-capable spreader and complete through the
scheduler.

## Public surface traced

| Item | Exact value |
|---|---|
| Purchase | `order_input` (`inputs`, order 51, `M/A/E`): catalog `lime` is `soil_amendment`, 3,500 c/t, next-morning delivery; `placeInputOrder` creates a `t` inventory lot |
| Work-order tool | `apply_lime`, `field_work`, order 16.5, phase `M/A/E` |
| Schema | `schemaWithExtraArgs('apply_lime','field_work', {...ZONE_SCOPE_PROPERTIES, fieldId, field_id, productId, product_id, product, tonsPerAcre, rateTonsPerAcre, rate_t_ac, tons_per_acre, spreaderId, spreader_id, incorporationPlanned, incorporation_planned, acres})`; required alternatives in `REQUIRED_TOOL_ARGS.apply_lime` (`field_id`/`fieldId`, and one of the four rate aliases) |
| Registration | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `createLimeWorkOrder` in `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` |
| Availability | phase `M/A/E`; no domain prerequisite; dispatcher blocks at Night via the non-read-only gate |
| Handler | `createLimeWorkOrder` → `createOperationWorkOrder(state,'fertilize',{...input,acres},{kind:'lime_soil',tonsPerAcre,hopperLoads,spreaderId,incorporationPlanned})` → `maybeActivateCropWorkOrder(..., {requireRunnable:true})` |
| Engine mutation | none at booking; state gets a work order. At completion: `applyLimeWorkOrder` (whole-field path) or `applyZoneDECommit` (zoned path) |
| Scheduler / Night | `runScheduler` → `applyCropWorkOrderCompletion` → `applyLimeWorkOrder`; per-zone `ZONE_COMPLETE` → `applyZoneDECommit('fertilize')` → `applyLimeToZones` |
| Persisted state | `workOrders[]` (effect `{kind:'lime_soil', tonsPerAcre, hopperLoads, spreaderId, incorporationPlanned}`), `field.soil.ph`, `field.zoneSoils`, `field.lime`, `inventory` (t lots), `ledger`, `field.zoneApplicationLogs` |
| Invariants | `assertStateInvariants` (no lime-specific check); completion `applyLimeWorkOrder` throws if inventory is short (never reached — see below) |
| Observation | `get_field_status` `limeStatus`, `get_soil_report` lime staleness, `get_soil_report` test; observation `limeAdvice`; work-order status/queue |
| Ledger | whole-field completion: debit `fertilizer`, credit `inventory` (`valueTaken`); scheduler posts fuel/wear per tick |
| Evidence | `source-verified` |

## Gates enforced at booking

1. field exists (`UNKNOWN_FIELD`), product is soil amendment priced per `t`
   (`VALIDATION_ERROR`), rate in `(0, 10]` t/ac (`VALIDATION_ERROR`).
2. zone request resolves from persisted geometry (`UNKNOWN_ZONE`, `CAPACITY_EXCEEDED`).
3. inventory check: `requestedTons + reservedTons <= availableTons`, where
   `reservedTons = reservedInventoryQuantity(...)` sums `order.acres ×
   effectData.tonsPerAcre` over every non-terminal (`complete`/`cancelled`/`failed`
   excluded) work order. Failure → `INSUFFICIENT_INVENTORY`.
4. spreader gate: an owned machine matching `spreaderId`
   (`machineId`/`equipmentId`) exists, its catalog row is `kind === 'spreader'`
   with capability `fertilize`, and `configure.installedOptions` includes
   `lime_spreader_kit`; otherwise `LIME_SPREADER_REQUIRED`
   (`enablingTool: buy_machine | configure_machine`).
5. pH ceiling: `field.soil.ph >= LIME_PH_CEILING` (7) →
   `LIME_AGRONOMIC_WINDOW_CLOSED`.
6. `incorporationPlanned` defaults to `false` (surface pass = 30% credit);
   `expectedPhDelta` and warnings are returned before inventory is spent.
7. `maybeActivateCropWorkOrder(..., {requireRunnable:true})`: with no
   machine/operator it calls `bindRunnableCropWorkOrder`, which tries free
   machines (any machine for lime; the capability verdict requires the kitted
   spreader) and queues the order (`QUEUED`) if the fleet is busy.

## The live defect: zoned completion never settles

The scheduler treats `fertilize` as a zone D/E operation
(`isZoneDEOp('fertilize') === true`). On any field with zones (every opening
field has two strip zones from `attachRealismZonesToField`):

- A whole-field lime order (`zones` undefined) is fanned out by
  `applyZoneDECommit` across all zones, and the whole-field
  `applyCropWorkOrderCompletion` branch is skipped by `!(deGated && deZoned)`.
- A zone-scoped lime order (`zoneId`/`zones[]`) completes per zone through
  `applyZoneDECommit`; the whole-field branch is likewise skipped.
- In `crop-zone-commit.ts` the `lime_soil` arm calls `applyLimeToZones` and
  `writeZonePlots`, then returns. It **never** calls `applyLimeWorkOrder`.
- `applyLimeWorkOrder` is the only place that consumes `lime` inventory
  (`lot.productId === 'lime'`), posts the `fertilizer`/`inventory` ledger entry,
  and writes `field.lime` (`status: incorporated | applied_pending_incorporation`,
  `appliedYearIndex`, `appliedDay`, `spreaderId`).

Consequences (all `source-verified`):

1. Lime tons are never debited on any zoned field. A single purchase supports
   repeated lime orders once the earlier work orders reach `complete`
   (reservation drops while inventory does not).
2. No fertilizer expense is posted for lime (only fuel/wear via `postWorkOrderCosts`).
3. `field.lime` is never stamped, so `limeStatus` stays `none`, `lime` staleness
   never starts, and the `lime` lifecycle (pending incorporation → incorporated)
   is dead on the default path.
4. The pH *does* change on the zone soil (`zoneSoils[zone.id].ph`), so the
   agronomic effect and the cash effect diverge.

## Other application findings

- `F-LP-03` (Medium): `apply_lime` has no completed-soil-test precondition.
- `F-LP-10` (Low): for a zone-scoped order `expectedPhDelta` is computed with
  `rateValue`, not `rateValue × order.acres / field.acres`; the preview
  overstates the field pH change (zone commit scales by the zone's share).
- Waste: `LIME_HOPPER_CAPACITY_KG = 400` reports `hopperLoads`; it does not
  block an over-capacity single load (per docs, intentional).

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | one entry; schema admits all four rate aliases, zone and spreader inputs |
| Reachable | Pass | purchasable lime + spreader (+ kit) yields a binding or queued order |
| Executed | Partial | booking, activation, queueing and pH mutation run; settlement (`applyLimeWorkOrder`) is skipped on zoned fields |
| Effective | Partial | zone pH changes and feeds quality, but cash/inventory/`field.lime` do not |
| Observable / recoverable | Partial | hopper loads, `expectedPhDelta`, `LIME_SPREADER_REQUIRED`, `SOIL_TEST_PENDING`; no reflection of actual consumption |
| Settled / durable | **Fail** | `F-LP-01` — inventory/expense/`field.lime` never posted on the default zoned path |
| Repeatable / economical | Partial | repeatable but exploitable: free repeated lime |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Rate, zone, inventory and spreader gates | source-verified | `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` |
| Spreader filter (kind `spreader`, capability `fertilize`, `lime_spreader_kit`) | source-verified | `catalog/data/equipment.json` (`lime_capable_spreader`), `src/farmbench/engine/scheduler/machine-capability.ts` (`lime_soil` verdict) |
| Reservation sums non-terminal work orders | source-verified | `src/farmbench/tools/registry-work-orders.ts#reservedInventoryQuantity` |
| `apply_lime` creates `operation: 'fertilize'` with `lime_soil` effect | source-verified | `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Zoned completion skips `applyLimeWorkOrder` | source-verified | `src/farmbench/engine/scheduler/index.ts` (`deGated && deZoned`, `applyZoneDECommit` call sites), `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`lime_soil` arm) |
| `applyLimeWorkOrder` is the only lime inventory/ledger/lifecycle writer | source-verified | `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (line 687) |
| Opening fields always carry zones | source-verified | `src/farmbench/engine/scenario.ts#buildStartingState` → `attachRealismZonesToField` |
| `field.lime` is never written on the zoned path | source-verified | `rg` for `lime: {` writers: `crop-operations.ts` and `scheduler/zone-commit.ts` (till) only |
