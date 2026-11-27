# Stage 9 — Harvest execution and quality grading

**Stage verdict: Partially functional.** Grading, integer-tonne quantization, rollback
and nutrient export are live and settle truth; the crop-scoped lifter is not a hard
binding requirement, so a generic harvester can still mint a graded lot.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| `beet_defoliator_lifter` catalog scope | `equipment.json:773-792` | source-verified | Reachable |
| Machine-scope rejection | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict:142-217` — catalog-wide `.some()` at `:205`; `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding:803-850` | source-verified | Effective (**fails**) |
| Root breakage / soil tare graded | `sugarBeetQuality` tare from soil water/delay `crop-quality.ts:158-162`; `quantityFactor = 1 - tare/100` `:426`; combine loss `harvest.ts#combineLossFromSettings` | source-verified | Effective |
| 35 t/ac integer tonnes | `sugar_beet.json:59-62`; `src/farmbench/engine/harvest.ts#harvestToInventory:434-439` (`Math.round`, safe integer) | source-verified | Settled |
| US No.1/2/sample, 0.75–1.2 value factor | `crop-quality.ts#sugarBeetQuality:163-174`; persisted on lot via `crop-completion.ts:1245-1248` | source-verified | Effective/Settled |
| Rejected work rolls back | `session-snapshot.ts#snapshotSessionMutable/#restoreSessionMutable`; `invokeBatch` rollback `dispatcher.ts`; validation returns before lot mint (`registry-work-order-harvest.ts:65-273`) | source-verified | Recoverable |
| Nutrient export reconciles | `settleCropNutrientsAtHarvest` called `crop-completion.ts:873`; cap by pool per `lat.md/crops.md` | source-verified | Settled |

## Full trace

- **Public tool / action + schema**: `harvest_field` (`field_work`, `M/A`, schema above) `registry-work-order-harvest.ts`; `activate_work_order` (`operations`/scheduler domain).
- **Registration / availability predicate**: one harvest registration; `machineCapabilityVerdict` used by both auto-dispatch and activation (SV).
- **Handler**: `createHarvestWorkOrder` builds `effectData` with `cropId`, optional `headerId`, frost data; activation resolves machine binding (`resolveMachineBinding`) and capability verdict; on acceptance `applyCropWorkOrderCompletion` runs.
- **Engine mutation**: `harvestToInventory` mints one integer-quantity lot with `valueCentsPerUnit = 4800 * settledValueFactor` (`crop-completion.ts:1182-1184`), grade from `quality.grade`, and `storageQuality` from `quality.quality` (`:1245-1248`); plow flag set (`:1293`).
- **Scheduler / Night caller**: `runScheduler` posts fuel/wear and gates completion; `advanceStoredCropQuality` at Night consumes the lot's storage record.
- **Persisted state + invariants**: lot ID `L-{order.id}`, quantity safe integer, grade, `storageQuality`; invariant checks safe-integer quantities and unique IDs.
- **Observation / alert**: `IMPLEMENT_INCOMPATIBLE`, `FROST_RISK`, `CROP_NOT_MATURE` codes; `observe.ts` alerts.
- **Ledger / NAV settlement**: growing-crop seam removed, inventory lot added; NAV counts lot `valueCents`.
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass | Lifter is catalog-buyable. |
| Executed | Pass | Real handler + scheduler. |
| Effective | **Fail for machine scope** | Catalog-wide capability check accepts any harvester (SB-02). |
| Observable/recoverable | Pass | Rejections specific and non-destructive. |
| Settled/durable | Pass | Integer lot + grade + storage record persist. |
| Repeatable/economical | Pass (tech) |  |

Findings: **SB-02** (primary), **SB-01** (grade not previewable).
