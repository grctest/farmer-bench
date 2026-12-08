# Findings and fixes

Ranked by severity. Evidence is source-verified unless labelled otherwise. Runtime is not re-probed.

Enhancement pass: confirmed 4, corrected 0, invalidated 0, new 0.

## High

### IC-63-3 - Tile installation and repair capital is absent from NAV

- **Severity:** High (economically unviable / major capital treatment gap)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`install_tile`); `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (`repair_tile`); `src/farmbench/engine/scoring.ts#collectRawSums`
- **Why:** Install debits `structures` and credits cash (`field-work.ts:1435-1446`); repair does the same (`infrastructure.ts:990-1001`). `computeNav` builds its structures bucket from `state.structures`, registered infrastructure assets and manure facilities (`src/farmbench/engine/scoring.ts:574-590`, `626-647`), not from the `structures` ledger account. A drainage install therefore reduces cash by the full cost and adds no NAV asset. Maintenance is also charged on the Night seam. The persona's main capital investment is invisible to its score.
- **Exact fix:** Represent installed tile as a capital asset in NAV (for example a depreciated `drainageCapitalCents` per field included in the structures or land-improvement bucket), or explicitly expense it and disclose that install is not recoverable. Keep repair and maintenance as expenses. Add an invariant that installed tile basis is non-negative and reconciled to its ledger postings.
- **Positive regression:** Install tile on a 100-acre field: cash falls by the install cost, NAV falls only by the expensed portion (or not at all for the capitalized portion), and the drainage capital line equals the posted basis. Selling/retiring the field releases or writes down the same basis once.
- **Negative regression:** A field with no tile has zero drainage capital; a repair does not create a second capital asset; a blown-out tile does not vanish from NAV.
- **Re-verified:** `field-work.ts:1435-1446` and `infrastructure.ts:990-1001` still debit `structures`; `scoring.ts:584-590` still builds the structures bucket from `state.structures` + `infrastructureAssetNavValueCents` + `manureFacilityNavValueCents`, with no `accountBalanceCents(ledger, 'structures')` (source-verified). The repair-completion posting at `crop-interventions.ts:190-209` repeats the same pattern. High stands.

## Medium

### IC-63-1 - Storm blowout queues an unbound order with no `repair_tile` activation alias

- **Severity:** Medium (partial mechanic / agent friction)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
- **Why:** A blowout creates `createWorkOrder({ operation: 'construct', effectData: { kind: 'repair_tile' } })` without machine/operator (`agronomy-field-weather.ts:236-249`). The scheduler's operation vocabulary has no `repair_tile` activation alias; the agent-facing `repair_tile` tool is an operations action that repairs directly and then marks any bound order complete (`infrastructure.ts:1008-1032`). Until the agent calls it, `repairPending` suppresses further blowout rolls (`agronomy-field-weather.ts:169-176`) and effective drainage stays at 15%.
- **Exact fix:** Either bind the auto-created order to the direct `repair_tile` action (effectData alias and activation path) or stop creating an unbound `construct` order and rely on the direct repair tool plus its alert. If an order is kept, expose its id and the exact `repair_tile` call in the notice.
- **Positive regression:** After a storm blowout, the agent can activate or directly settle the queued repair through `repair_tile`, and drainage returns above 15% without leaving a dangling order.
- **Negative regression:** No blowout creates no order; a direct repair with no queued order still works; a duplicate repair returns `NO_BLOWOUT` without posting twice.
- **Re-verified:** the order is still created unbound at `agronomy-field-weather.ts:236-249` from `:190-250`, and `:169-176` still suppresses new rolls while it is pending; `repair_tile` still settles directly at `infrastructure.ts:966-1056` (source-verified).
- **Nuance:** the order's completion path is implemented - `applyTileRepairCompletion` (`crop-interventions.ts:178-232`) is reached from `crop-operations.ts:1555` and `crop-completion.ts:1682` - so once a construct-capable machine and operator are bound (via `activate_work_order`, `registry-work-order-activation.ts:132`), the tile can be repaired through the order. The residual defect is that nothing binds or exposes that activation path, not a missing settlement. Medium stands.

### IC-63-2 - Ponding relief uses design capacity instead of effective drainage

- **Severity:** Medium (partial mechanic / inconsistent derate)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tile-drainage.ts#wetSpotPondingDays`
- **Why:** `drainedShare` reads `field.tile.drainageCoefficientMmPerDay / 25 + 0.5` (`346-354`), ignoring `effectiveDrainageCoefficientMmPerDay`'s condition, blowout, blocked outlet, controlled retention and infrastructure service factor (`185-203`). A blown-out or blocked system therefore gets the same ponding relief as a healthy one, unlike `drainageTrafficabilityGain`.
- **Exact fix:** Compute `drainedShare` from `effectiveDrainageCoefficientMmPerDay(field)` (with the same 25 mm/day normalization and clamp), not the raw design coefficient.
- **Positive regression:** With a blowout or blocked outlet, ponding days are higher than for the same field with healthy tile.
- **Negative regression:** A healthy, free-draining system keeps its current ponding relief.
- **Re-verified:** `wetSpotPondingDays` at `tile-drainage.ts:333-355`, with `drainedShare` reading the raw design coefficient at `:346-349`; `effectiveDrainageCoefficientMmPerDay` is `:185-203` (source-verified). Medium stands.

### IC-63-4 - `install_tile` ignores the caller's design and always installs the default

- **Severity:** Medium (advertised design surface not implemented)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
- **Why:** The handler always sets `const system: TileSystem = DEFAULT_TILE_SYSTEM` and reports `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition` and `waterwayCondition` as `ignoredArgs` when supplied (`1397-1406`). `TILE_DESIGN_BOUNDS` and `validateTileSystem` exist, but the public install path never lets the agent choose a design inside them. The prompt asks for spacing/depth/coefficient bounds; the current surface is default-only.
- **Exact fix:** Read the optional design keys from input, validate them with `validateTileSystem`, and pass the validated system to `installTile` and `tileInstallationCostCents`. If a fixed design is intentional, remove the keys from the schema and document "default design only" instead of echoing them as ignored.
- **Positive regression:** A caller-supplied 10 m / 1.0 m / 15 mm/day design inside bounds is installed and priced; an out-of-bounds design is refused with `VALIDATION_ERROR` before cash moves.
- **Negative regression:** Omitting the design still installs `DEFAULT_TILE_SYSTEM`; invalid fractions or negative depth never reach state.
- **Re-verified:** `field-work.ts:1397-1406` still hard-codes `DEFAULT_TILE_SYSTEM` and filters the seven design keys into `ignoredArgs`; `validateTileSystem` (`tile-drainage.ts:95-140`) and `TILE_DESIGN_BOUNDS` (`:84-92`) still exist but are only reached through `installTile`/`tileInstallationCostCents` with the default (source-verified).
- **Conflict with the prompt note:** the prompt's "Resolved since audit: TD-01 (`install_tile` validates caller design against `TILE_DESIGN_BOUNDS`)" does not match current source. The report's IC-63-4 is the accurate statement; TD-01 should not be treated as resolved.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| IC-63-3 | Confirmed (High) |
| IC-63-1 | Confirmed (Medium); completion path noted, activation remains the gap |
| IC-63-2 | Confirmed (Medium) |
| IC-63-4 | Confirmed (Medium); contradicts the prompt's TD-01 "resolved" note |

No finding was invalidated, corrected or newly added. All four are source-verified at their cited symbols in the current tree.
