# Stage 03 — Application mechanics

## Scope

Verify `soil.ts#applyLime` raises pH and `phQualityFactor`, surface passes
wait for tillage incorporation, and the rate/units change real persisted soil
state.

## Public surface and registration

| Item | Trace | Evidence class |
|---|---|---|
| Tool | `apply_lime`, `src/farmbench/tools/registry/field-work.ts` order 16.5, domain `field_work`, action `lime`, phase `M/A/E` | source-verified |
| Input schema | `schemaWithExtraArgs('apply_lime','field_work', ...)`: `fieldId`/`field_id`, `productId`/`product_id`/`product`, `tonsPerAcre`/`rateTonsPerAcre`/`rate_t_ac`/`tons_per_acre` (0, 10], `spreaderId`/`spreader_id`, `incorporationPlanned`/`incorporation_planned`, `acres`, zone keys, activation keys; `additionalProperties: false` | source-verified |
| Required alternatives | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.apply_lime`: `[field_id|fieldId]` and `[tonsPerAcre|rateTonsPerAcre|rate_t_ac|tons_per_acre]` | source-verified |
| Availability predicate | No `available`/`prerequisite`; phase-gated only by `M/A/E` via `toolsForPhase` in `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Registration count | One `name: 'apply_lime'` definition; no alias or placeholder | source-verified |

## Handler trace (`createLimeWorkOrder`)

`src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`:

1. Resolves simple field (`UNKNOWN_FIELD`), product (default `lime`, else must be
   `category === 'soil_amendment'` and `base_price.unit === 't'`), rate
   `(0, 10]` t/ac, zone-scoped acres via `acresForZoneCreate`.
2. Computes hopper loads from `LIME_HOPPER_CAPACITY_KG = 400`; hopper capacity
   is disclosed as a load count, not enforced as an order cap.
3. Enforces inventory: `availableTons` over lime lots with `unit === 't'`, minus
   `reservedInventoryQuantity` from open lime orders (acres × rate). Rejection:
   `INSUFFICIENT_INVENTORY` (no mutation).
4. Spreadergate: must resolve an owned machine with catalog `kind === 'spreader'`,
   `capabilities` includes `fertilize`, and `configure.installedOptions`
   includes `lime_spreader_kit`. Refusals are `LIME_SPREADER_REQUIRED` with
   `enablingTool: 'buy_machine' | 'configure_machine'`.
5. pH ceiling: `field.soil.ph >= LIME_PH_CEILING` (7.0) refuses with
   `LIME_AGRONOMIC_WINDOW_CLOSED` and `{fieldId, ph, ceilingPh}`.
6. Books `{kind:'lime_soil', tonsPerAcre, hopperLoads, spreaderId,
   incorporationPlanned}` through `createOperationWorkOrder` and
   `maybeActivateCropWorkOrder({requireRunnable: true})`. Default
   `incorporationPlanned` is `false` (surface pass).
7. Reports `expectedPhDelta` from `applyLime(field.soil, effectiveRate)`, where
   `effectiveRate = incorporationPlanned ? rate : rate * 0.3`.

## Engine mutation trace

- `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (called from
  `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` on
  work-order completion):
  - consumes `effectData.tonsPerAcre * order.acres` tons of lime lots (`unit
    't'`) and posts `debit fertilizer / credit inventory` at consumed value.
  - computes `treatedShare = order.acres / field.acres`,
    `appliedRate = tonsPerAcre * treatedShare`,
    `pendingIncorporation = incorporationPlanned === false`;
  - calls `applyLime(field.soil, pending ? appliedRate * 0.3 : appliedRate)`;
  - stamps `field.lime = {status: pending ? 'applied_pending_incorporation' :
    'incorporated', appliedYearIndex, appliedDay, spreaderId}`.
- `src/farmbench/engine/soil.ts#applyLime`: `shift = min(1, tonsPerAcre / 2)`;
  `ph = min(8.5, ph + (LIME_NEUTRAL_PH - ph) * shift)` with
  `LIME_NEUTRAL_PH = 6.8`.
- `src/farmbench/engine/soil.ts#phQualityFactor`: 1 in `[6, 7]` (`PH_OPTIMAL_BAND`),
  falling to 0.7 at pH 5.0 or 8.0. Consumed in
  `src/farmbench/engine/agronomy.ts` Night crop-quality inputs (`nutrientQuality
  = cropNutrients.nutrientQuality * phQualityFactor(soil.ph)`), so a pH change
  reaches the season quality integral and harvest yield.
- Tillage: `src/farmbench/engine/crop-operations.ts` till completion detects
  `field.lime.status === 'applied_pending_incorporation'` and raises pH by
  `(6.8 - ph) * 0.2`, then sets status `incorporated`.

## Findings relevant to this stage

- **L-01 (High)** — `applyLime` lowers pH when `soil.ph > 6.8`, contrary to its
  own contract comment ("above it lime is wasted: the correction shift is
  zero"). `apply_lime` permits pH 6.8–6.999 (ceiling 7.0) and applies negative
  correction. See [findings-and-fixes.md](findings-and-fixes.md).
- **L-03 (High)** — Surface pass + tillage does not reach the advertised full
  credit: tillage only adds 20% of the remaining gap, so for a strongly acidic
  field (pH 5.0, 2 t/ac surface → 5.54 → tillage 5.79) the field never reaches
  neutral 6.8.
- **L-05 (Medium)** — An activation refusal (`IMPLEMENT_INCOMPATIBLE`) returns
  a rejection code but leaves the proposed lime order persisted and reserving
  inventory.
- **L-07 (Medium)** — Auto-binding of a lime order never pairs the tractor with
  the mounted spreader; orders queue with `queuedReason: 'phase_capacity'`
  even though the real cause is a capability/attachment requirement.

## Status

- Exposed/reachable: yes (`source-verified`).
- Executed: source path exists (`scheduler` → `applyCropWorkOrderCompletion` →
  `applyLimeWorkOrder`), runtime not re-probed.
- Effective: partially — pH moves in the intended direction only below 6.8 and
  full credit after surface+tillage is not delivered.
- Outcome: **partially functional** (`source-verified`).
- Runtime probe: not performed.
