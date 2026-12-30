# Stage 3 — Application mechanics

## Scope

Verify `applySprayWorkOrder` respects label, PHI/REI/buffer and `resistanceFactorAfterSpray` while debiting inventory, and that the application changes real soil/seed/crop state with the published rate and units, not just a notice.

## Verdict

**Partially functional.** The completion path mutates real field chemical state, debits inventory, prices and posts the chemical to `crop_protection`, stamps REI/plant-back and refreshes resistance. One boundary defect remains: the `spray_field` pre-check reads only the camelCase rate key, so the documented `rate_l_ac` alias bypasses the `LABEL_RATE_EXCEEDED` refusal (F-CP1).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `spray_field` is one registry entry, phase `M/A/E`, domain `field_work` | `src/farmbench/tools/registry/field-work.ts:348` | source-verified | Pass |
| Exposed | Closed schema admits `product_id`/`productId`, `field_id`/`fieldId`, `rate_l_ac`/`rateLPerAc`/`rateLPerAcre`/`rate`, setup, tank mix and ticket keys | `src/farmbench/tools/input-schema-fallbacks.json` (`spray_field` keys); `schemaWithExtraArgs` | source-verified | Pass |
| Reachable | No hidden prerequisite; phase-gated by `toolsForPhase` | `availableToolsForState`; `TOOLS_BY_PHASE` | source-verified | Pass |
| Reachable | Requires delivered inventory (L), scouting for threshold pests, and drift tolerance | `createSprayWorkOrder` L-filter; `sprayThresholdBlock` (`field-work-resistance.ts:118`); `sprayDriftDecision` (`field-work.ts:~380`) | source-verified | Pass |
| Executed | `spray_field` → `createSprayWorkOrder` → activation/scheduler → `applySprayWorkOrder` | `field-work.ts:439`; `registry-work-orders.ts:2001`; `crop-completion.ts:1772`; `crop-operations.ts:1384` | source-verified | Pass |
| Executed | Inventory debited at completion by `rate × acres` (rounded to integer L) | `applySprayWorkOrderCore` (`crop-operations.ts:866`), `quantityL` and inventory loop | source-verified | Pass |
| Executed | Label policy: PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED hard-block; stage/pollinator/rate/annual-cap price under standard and block under strict | `checkZoneSprayBlocks` (`work-order-label-checks.ts:365`); `checkStandardSprayBlocks` (`:525`); `BLOCKING_LABEL_REASONS` (`:283`); `STRICT_BLOCKING_LABEL_REASONS` (`:298`) | source-verified | Pass |
| Executed | Caller timing hints cannot waive a persisted PHI/REI/plant-back/buffer fact | `sprayLegalContextWithBuffer` (`work-order-planning.ts:451`) prefers derived state values | source-verified | Pass |
| Executed | Boundary `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `sprayThresholdBlock` gates | `field-work.ts:400-440` | source-verified | **Partial** — F-CP1 (`rate_l_ac` bypass) |
| Executed | Resistance accrues per chemistry from completed sprays | `agronomy.ts` `fieldMoaResistance` → `resistanceFactorAfterSpray` (`application-constraints.ts:1814`) via `sprayResistanceFlags`; `resistanceStampAfterPass` | source-verified | Pass |
| Effective | Persisted field state changes: `sprayApplications`, `sprayRateByProduct`, `rei`, `plantBack*`, `herbicideCarryover`, `sprayDamage`, `weedSeedbank`, `beneficials` | `applySprayWorkOrderCore` field map (`crop-operations.ts:~1150-1230`) | source-verified | Pass |
| Settled | Ledger posts `crop_protection` debit vs `inventory` credit (plus shortfall payable/standing cash) | `applySprayWorkOrderCore` `postLedgerEntry` | source-verified | Pass |
| Settled | Replay safety: completion is tied to order id/`lastProgressTick` | `scheduler/index.ts` (`applyCropWorkOrderCompletion` only on transition to complete) | source-verified | Pass |
| Repeatable | Same-mode resistance and annual caps persist and reset at the year boundary | `sprayRateYearIndex`; `priorYearSpraysByMode` in agronomy | source-verified | Pass |

## Trace

- **Boundary.** The `spray_field` handler (`field-work.ts`) runs `workWindowBlock`, drift decision, `sprayThresholdBlock`, a rate cap check (`labelRateExceeded`), and `duplicateSprayForField`; then calls `createSprayWorkOrder` and `withRecordedSprayMode`.
- **Booking.** `createSprayWorkOrder` validates field/product (crop_protection and unit L), positive finite rate, stage match, owned sprayer resolution, changeover, zone scope, sprayer setup bounds, tank-mix compatibility, inventory reservation, expiry marker, legal label blocks, label violations, and funding. It persists a `spray_field` effect carrying `productId`, `rateLPerAcre`, setup, ticket and resolved sprayer id; then `maybeActivateCropWorkOrder(requireRunnable: true)`.
- **Completion.** The scheduler advances the order and, on transition to `complete`, calls `applyCropWorkOrderCompletion` → `applySprayWorkOrder`. `applySprayWorkOrderCore` debits the product lots (`quantityL = round(appliedRate × acres)`), posts the ledger, updates field state, prices drift complaints and stop breaches, and applies expired-stock violations; `applySprayWorkOrder` then writes sprayer residue/contamination.
- **Label gates.** `sprayLegalContextWithBuffer` derives harvest day, hours since REI, plant-back elapsed days and sensitive distance from state first; caller numbers are only used when no state fact exists. A caller buffer is max'd against the label buffer.
- **Resistance.** On each agronomy pass `fieldMoaResistance` replays completed spray work orders through `resistanceFactorAfterSpray`; the persisted factor feeds the next spray's threshold gate and the observation readout.
- **State change is real.** A completed spray increments `sprayApplications`, writes `sprayRateByProduct` for the year, stamps `rei`, the plant-back horizon, `herbicideCarryover`, `sprayDamage`, `weedSeedbank` and removes beneficials for a broad-spectrum insecticide. These fields are consumed by yield/quality (stages 4–5).

## Findings touching this stage

- F-CP1 (Medium) — `spray_field` max-rate pre-check ignores the `rate_l_ac` alias.
- F-CP2 (Medium) — expiry is a lot-id substring, not a shelf life.

