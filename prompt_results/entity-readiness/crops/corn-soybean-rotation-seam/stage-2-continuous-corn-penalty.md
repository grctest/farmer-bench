# Stage 2 — Continuous-corn penalty

## What the design requires

`continuousCornYieldFactor` applies the documented 5%, 10% and 15% yield-ceiling
penalties only for consecutive corn and releases when soybean intervenes.
Source: `lat.md/crops.md` (Yield and harvest), prompt §3.2.

## Stage verdict

**Partially functional.** The ladder math is correct and is wired into the
whole-field grain harvest, but it is **not applied on zoned fields**, and every
opening field in the single realism mode carries two zones. On the canonical
365-day run the documented 5/10/15% ceiling therefore cannot fire; only a
residual rotation-quality penalty in the agronomy tick acts. See
[findings-and-fixes.md](findings-and-fixes.md) F-01.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Ladder: 2nd corn 0.95, 3rd 0.90, 4th+ 0.85, 1st 1.0; throws below 1 or non-integer | source-verified | `src/farmbench/engine/yield.ts#continuousCornYieldFactor` (L352-372) |
| Consecutive count treats `corn` and `corn_early` together and resets on any other crop | source-verified | `src/farmbench/engine/yield.ts#consecutiveCornSeasons` (L47-61) |
| `harvestedYield(..., rotation)` applies the factor; legacy 3-arg callers unchanged | source-verified | `src/farmbench/engine/yield.ts#harvestedYield` (L76-88) |
| Whole-field grain harvest passes `{ fieldHistory, cropId }` | source-verified | `src/farmbench/engine/crop-completion-harvest.ts` L901-906 |
| Whole-field observation projection passes the same rotation context | source-verified | `src/farmbench/engine/observe-views.ts` L4406-4411 |
| **Zoned** harvest yield does **not** call `harvestedYield`/`continuousCornFactorForHistory` | source-verified | `src/farmbench/engine/crop-zone-commit.ts` L841-854 → `crop-zones.ts#zoneHarvestYieldPerAcre` L1270-1301 |
| Every opening field carries 2 zones, so all canonical harvests route zoned | source-verified | `src/farmbench/engine/scenario.ts` L725-741, `buildOpeningStripZonesForField` L304 |
| Scheduler routes zoned D/E orders to `applyZoneDECommit` (never whole-field settle) | source-verified | `src/farmbench/engine/scheduler/index.ts` L2660-2691 |
| `harvest_field` routes zoned fields to `createZonedHarvestWorkOrder` | source-verified | `src/farmbench/tools/registry-work-order-harvest.ts` L199-202 |
| Agronomy applies an approximate per-zone rotation quality penalty (`rotationPenaltyForFieldZone`), not the 5/10/15 ladder | source-verified | `src/farmbench/engine/agronomy.ts` L2321-2335 |
| Ladder tests exist (helper-level only) | committed-artifact | `tests/unit/engine/calibrated-agronomy.test.ts` L119-123; `tests/unit/w2-soil-timing.test.ts` L58-96 |

## Complete trace (whole-field path — the only live one for the ladder)

| Element | Reality | Source symbol |
|---|---|---|
| Public tool / action | `harvest_field` (phase `*`), then scheduler completion at D/E | `src/farmbench/tools/registry/field-work.ts` L655 |
| Schema / registration | closed schema; one registry entry; no prerequisite; `isAgentAdmitted` | `field-work.ts` L663-711; `registry.ts#providerVisibleTools` |
| Handler | `createHarvestWorkOrder` → whole-field (no zones) → `createHarvestWorkOrder`'s harvest-order builder | `registry-work-order-harvest.ts` L170+ |
| Engine mutation | `applyHarvestCompletion` → `biologicalYield` → `harvestedYield(biological, (1-loss)·shatter, 1, {fieldHistory, cropId})` | `crop-completion-harvest.ts` L901-906 |
| Scheduler / Night caller | `applyCropWorkOrderCompletion` at D/E completion (unzoned fields only for this branch) | `scheduler/index.ts` L2690+; `crop-completion.ts#applyCropWorkOrderCompletion` L1743 |
| Persisted state / invariants | Resulting yield feeds the lot quantity; history row written with the realized yield | `crop-completion-harvest.ts` L507/L531 |
| Observation / alert | `get_field_status` exposes `fieldHistory`; harvest `explain`/`yieldLimiters` does **not** name the continuous-corn factor | `observability.ts` L1159; `observe-views.ts#harvestExplainView` (no continuous-corn limiter) |
| Ledger / NAV | Yield reduction lowers lot quantity → lower inventory value and sale proceeds | `crop-completion-harvest.ts#postHarvestLedger`, harvest lot creation |
| Evidence class | source-verified; committed-artifact for tests | |

## Complete trace (zoned path — the default)

| Element | Reality | Source symbol |
|---|---|---|
| Public tool / action | `harvest_field` → `createZonedHarvestWorkOrder` → per-zone harvest orders | `registry-work-order-harvest.ts` L199-202, `createZonedHarvestWorkOrder` L560 |
| Engine mutation | `applyZoneDECommit` → `settleZonedHarvest` → `zoneHarvestYieldPerAcre(stand)` — **no rotation context, no continuous-corn factor** | `crop-zone-commit.ts` L852-854; `crop-zones.ts` L1270-1301 |
| Scheduler caller | `scheduler/index.ts` `ZONE_COMPLETE` + fan-out at 2660-2691 | `scheduler/index.ts` |
| Residual rotation effect | `agronomy.ts` applies `refinedRotationQualityFactor` + `rotationPenaltyForFieldZone` to `managementQuality` (a daily-quality channel), not the 5/10/15% yield ceiling | `agronomy.ts` L2321-2335 |
| Observation | Zoned field status shows the crop history, but no continuous-corn limiter or projected penalty | `observability.ts` L1159 |
| Ledger / NAV | Lot quantity is produced from the unpenalized zoned yield, so the economic penalty is absent | `crop-zone-commit.ts` L1670+ |
| Evidence class | source-verified | |

## Why this matters

`lat.md/crops.md` states the 5-15% continuous-corn yield-ceiling penalty is live
and `harvestedYield(..., { fieldHistory, cropId })` implements it. In the single
realism build the opening field (F-001) has two zones, so a corn-after-corn year
is settled through `settleZonedHarvest` and never reaches `harvestedYield`. The
documented ladder is therefore dead in the canonical run.

