# Stage 2 — Daily generation and storage dynamics

**Verdict: Fully functional (source-verified).**

Daily manure accrues to the herd pool in `livestock-tick.ts`, is moved into the storage seam by one Night pass, is capped by facility headroom, charges an overflow fine with a stable notice, and is persisted across ticks. The estimator shown in `manage_manure status` is labelled and can diverge for feedlots (MMP-14).

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| Daily herd generation (per tick) | `source-verified` | `src/farmbench/engine/livestock-tick.ts:1665` (`manureKgPerHead: animal.daily_manure_kg_per_head / 4`) → `src/farmbench/engine/livestock.ts:321` | accrues 4×/day from catalog per-head rate |
| Single Night fill | `source-verified` | `advanceManureStorageNight` (`src/farmbench/engine/manure-storage.ts:556`) called from `src/farmbench/engine/finance-system.ts:184` | fills by `manureReconciliation(state).fillKg` |
| Reconciliation baseline | `source-verified` | `manureReconciliation` (`manure-storage.ts:445`), `manureStorageLastHerdKg` | delta avoids double counting |
| Capacity clamp + overflow | `source-verified` | `manure-storage.ts:568-640` | `acceptedKg = min(generation, headroom)`; `clampLossKg = generation - acceptedKg` |
| Overflow fine | `source-verified` | `MANURE_STORAGE_KINDS[kind].overflowFineCents` (`:87`); `pay(..., 'fines')` (`:606`) | pit 12,000¢ / lagoon 18,000¢ / stockpile 8,000¢, once per mark |
| Overflow notice | `source-verified` | notice code `MANURE_OVERFLOW` (`:613`) | maps to `manage_manure` (`observe-alerts.ts:5676`) |
| Mass conservation | `source-verified` | `assertManureStorageMassConservation` (`src/farmbench/engine/state/manure-invariants.ts:322`) registered at `invariants.ts:208` | `filled - applied - hauled - windrowFeed - clampLoss == Σ levelKg` (±1 kg) |
| Storage condition decay | `source-verified` | `structuresWearNight` (`src/farmbench/engine/finance/structure-wear-night.ts`), `MANURE_FACILITY_MONTHLY_WEAR_PCT = 0.5` | condition falls 0.5 on `day % 30 === 0` |
| Estimator labels | `source-verified` | `manage_manure status` (`registry/manure-storage.ts:216-256`) | publishes `dailyGenerationKg` (`calibrated_per_head`) and `nightFillKg` (`herd_pool_delta`) separately |
| `calibratedSpecies` mapping | `source-verified` | `manure-storage.ts:310` | layer/broiler/sheep/swine/guardian_dog mapped; `feedlot` falls back to `beef_cow_calf` (25 kg vs catalog 20) → **MMP-14** |

## Tick trace

1. Livestock tick (`livestock-tick.ts:1665`) adds `daily_manure_kg_per_head / 4` to `herd.manureKg` each of the four phases; the catalog rate for layer is 0.025 kg/head/day, matching `SPECIES_LIFECYCLE_BASELINES.layer`.
2. `runTick` (`src/farmbench/engine/tick.ts:83`) runs the systems and calls `assertStateInvariants` (`tick.ts:122`).
3. On the Night phase, `createFinanceSystem` (`finance-system.ts`) invokes `advanceManureStorageNight(next, ctx.clock, ctx.seed)` at line 184.
4. `advanceManureStorageNight` computes `generation = manureReconciliation(state).fillKg`, draws today's already-recorded applications (`appliedTodayKg`, skipping `storageDrawn` records), fills headroom proportionally, clamps overflow with a per-facility mark, posts the overflow fine and notice once, cures windrows, writes `filledKg`/`clampLossKg` into `massLedger`, and resets `manureStorageLastHerdKg` after drawing `clampLossKg` from the herd pool.
5. The next invariant pass checks `assertManureStorageState` (`invariants-extra.ts:1500`) and `assertManureStorageMassConservation` (`manure-invariants.ts:322`).

## Arithmetic (standard opening, 60 layers)

- `dailyManureKg = 60 × 0.025 = 1.5 kg/day`; `365 × 1.5 = 547.5 kg/yr`.
- A 3,000 kg pit fills ~18 % in one year; overflow is unreachable at opening herd size without a much smaller store or a much larger herd.
- With the storage seam absent at opening, every Night is a no-op (`manure-storage.ts:561`). The first Night after `manage_manure action=register` sweeps the accumulated herd pool into the new facility (`fillKg = herdKg - 0`).

## Findings

- **MMP-14 (Low):** `calibratedSpecies` maps `feedlot` to `beef_cow_calf` (25 kg/head/day) while the settled herd pool accrues the catalog `feedlot` value (20 kg/head/day). A 100-head feedlot shows `dailyGenerationKg: 2,500` in `status` but accrues 2,000.
- Note (not a defect): overflow/`clampLossKg` removes the un-stored mass from the herd pool so the same kilogram cannot be applied twice.
