# Gate 3 — Progressive and bounded

**Result:** Functional.
**Evidence class:** `source-verified` (no runtime probe).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | Repeated `start_work_order` + `activate_work_order` (`weed`/`stone_pick`); `repair_machine`; `defer_upkeep` |
| Availability predicate | phase `M/A/E`; the weed gate blocks seedbank ≥ 0.5 (`WEED_TOO_LARGE_FOR_MECHANICAL`) and block < 0.1 (`WEED_PRESSURE_BELOW_THRESHOLD`) |
| Handler | `applyFieldOperationCompletion`; `createMachinerySystem`; `applyMachineWear` |
| Engine mutation | seedbank, stone load, sprayDamage, compaction, condition, `weedResistance.factor`, `sameModeStreak` |
| Scheduler / Night caller | `agronomy` (seedbank growth), `machinery` (wear, breakdown, fouling, fire, spill), `finance` (debt) |
| Persisted state | same field/machine scalars; `state.upkeep` items |
| Observation / alert | `weed:<field>:seedbank` (medium ≥ 0.25, large ≥ 0.5), `weed:<field>:resistance` (≥ 0.5), `crop:stone_load:<field>` |
| Recovery action | re-pass, `repair_machine`, `manage_work_windows`, `spray_field` |
| Buyer / disposal gate | later, at harvest |
| Ledger / NAV | repair debits (`repairs`/`cash`), resale write-down on condition loss |
| Exact source symbols | `application-constraints.ts#mechanicalSeedbankAfter` (1091), `#resistanceStampAfterPass` (1852), `#crossFieldResistanceUplift` (1887), `soil-grading.ts#compactionUplift` (97), `machinery.ts#applyMachineWear` (252), `#breakdownHazard` (288), `machinery-system.ts#tillageImplementBreakageHazard` (1812) |
| Evidence class | `source-verified` |

## Bound table (source constants)

| Quantity | Bound | Symbol |
|---|---|---|
| Seedbank | `[0,1]`, `mechanicalSeedbankAfter` halves at most per pass, fails → `×1.05 + 0.02` | `application-constraints.ts:1091-1104` |
| Stone load | integer `0..3`; each pass drops exactly 1 class | `crop-operations.ts:2092`, `soil-grading.ts:324-334` |
| Bruise dockage | `load * 0.04`, max 0.12 | `stoneBruiseDockagePct` |
| Harvester stone damage probability | `load * 0.1`, capped 0.30 | `stoneDamageProbability` |
| Stone strike repair | `8,500 × max(1, load)` cents; condition loss `min(6, 2 × max(1, load))` points | `crop-completion-harvest.ts:576-621` |
| Compaction per forced wet/frozen stone pick | `+0.05 / +0.03`, clamp `min(1, …)` | `crop-operations.ts:2101-2121` |
| Wet-pass compaction uplift | capped `0.25` (`confined × 0.5`) | `soil-grading.ts:97-119` |
| Wear per tick | `min(5, hours × wearFactor × 0.1) × weather × (1 + overload + fouling)` | `machinery.ts:252-286` |
| Breakdown hazard (per working tick) | `min(0.25, 0.01 + 0.15 × (100−cond)/100 × min(1, hours/10))`, uplifted to cap `0.60` | `machinery.ts:288-317` |
| Tillage implement structural break | capped 0.12 | `machinery-system.ts:1812-1834` |
| Resistance per same-mode pass | `+0.06`; streak ≥ 2 adds `0.1 × (streak − 1)`; clamp 1 | `application-constraints.ts:1845-1872` |
| Cross-field resistance carry | 20 % of source peak, capped 0.30 | `application-constraints.ts:1881-1903` |
| Fouling wear uplift | `fouling × 0.10` | `machinery.ts:735-747` |
| Grounding | condition < 40 → `machineWorkRateFactor` 0 and machine grounded | `machinery.ts:362-369`, `640`, `767` |

## Progression

Skipping passes compounds: an escaped stand adds `+0.06/day`, so a 30-day neglected stand moves `0.15 → 1.0` (clamp reached); each same-mode pass adds resistance that shrinks later efficacy (`efficacyShare = 1 − 0.5 × factor`); an unremoved stone class raises both the bruise dockage and the per-harvest damage probability linearly, so the marginal loss grows with the load.

## Gaps

- Zoned commits use a flat 0.5 seedbank multiplier and an integral stone decrement with no resistance, trample or compaction term (F-01).
- `stone quality factor` floors at `max(0.7, 1 − dockage × sensitivity)` so the value-channel loss saturates at 30 %; the quantity channel is separate (F-05).
- Nothing bounds `field.compaction` by an invariant (F-10), although writers clamp to 1.

## Result

Functional: progression is monotone, explicitly clamped and integer-settled.
