# 7 — Repeat-cut parity

## Scope

Schedule a second cut in every zone and compare counts, grade, and lot structure across zones under the same seed; verify parity or an explained zone-specific cause rather than a first-cut-only implementation.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical 365-day opening; `F-001` two 20-ac zones, `cut_flowers` 4 expected cuts (Jun/Jul/Aug/Sep windows) |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks |
| Evidence | `source-verified` only |

## Evidence matrix

| Gate | Public tool / action | Handler | Engine / mutation | Persisted state & invariants | Observation / alert | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|
| Second cut booked | `harvest_field` with `zones:['Z-01','Z-02']` | `createZonedHarvestWorkOrder` | `planHarvestFanout` re-runs `isZoneHarvestReady` → `flowerStandHarvestReady` for each zone against the same persisted `cutsThisYear` | each zone has its own `flowerCutting` counter | `zoneResults` lines; skip head-lines | `zone-fanout.ts#planHarvestFanout` (269), `phenology.ts#flowerStandHarvestReady` (406) | source-verified |
| Post-cut reset | — | `harvestZone` | non-final cut: stand → `planted`, GDD 0, daily/cumulative quality 1, `cutsThisYear + 1`; final cut clears stand to fallow | `flowerCutting.cutsThisYear` persisted; `flowerCutLedgerError` bounds `0..expectedCutsPerYear` | — | `crop-zones.ts#harvestZone` (~1572–1610), `state/invariants-advanced-systems.ts#flowerCutLedgerError` (347) | source-verified |
| Year boundary | — | `harvestZone` / `flowerStandHarvestReady` | `flowerCutCycleForYear` resets `cutsThisYear` to 0 for a new crop year; replay guard rejects duplicate reset or lost plan | cycle start year/day persisted; `cutsThisYear` bounded | — | `phenology.ts#flowerCutCycleForYear` (385), `crop-zones.ts#assertFlowerCutRolloverReplay` (1211) | source-verified |
| Cross-zone parity | — | — | **no invariant or persisted skip record**; a zone may sit at cut N while a sibling sits at cut N-1 | only a transient booking notice; no persisted reason | per-zone cut counters are not in zone reads (FZ-08) | `crop-zones.ts` (no `assertZoneCutParity`), `zone-fanout.ts#mixedFieldNotice` (148) | source-verified |
| Zone-specific weather cause | agronomy tick | `advanceAllZones` inside `agronomy.ts` zone branch | **one `localWeather` offset per field is passed to every zone** (`tMinC/tMaxC/frostMinC/heat-dome`), so zones cannot diverge by weather; only soil/stand/rotation channels differ per zone | soil differs per `zoneSoils`; weather does not | — | `agronomy.ts` zone loop (~2120–2190), `crop-zones.ts#advanceAllZones` (903) | source-verified |
| Hot-day carryover across cuts | — | `advanceZoneTick` / `harvestZone` | `floweringHotDays` is only written when `> 0` and is not cleared by the non-final cut reset | stale hot-day count biases later cuts' heat factor and kill gate | `crop:flowering_heat` alert only for whole-field stands | `crop-zones.ts#advanceZoneTick` (~887), `#harvestZone` (~1572), `agronomy.ts` (~2006) | source-verified |
| Cooler / sale after cut | `manage_storage action=hold_flowers`, `sell_direct` | `holdFlowers` / channel handler | whole-lot `flowerCoolerCapacityGate`; only one 2,400-bunch cooler; every sale outlet requires cooler holding | lot `storageStructureId` unset after zoned harvest | `COOLER_FULL` (no partial hold) | `infrastructure-assets.ts#flowerCoolerCapacityGate` (564), `storage.ts#holdFlowers` (1871) | source-verified |

## Result

**Partially functional.** The repeat-cut mechanism is real and shared: every zone advances its own `flowerCutting` counter, each cut re-runs the same window/stage gate, the lot id gains `-cut2`, `-cut3`, `-cut4`, and the year boundary resets through `flowerCutCycleForYear`. A second cut is therefore structurally supported rather than first-cut-only.

However, cross-zone parity is not enforced or recorded: an unready zone is only skipped in a transient fan-out notice, and there is no persisted skip reason or parity invariant (FZ-06), so a zone can lag without an explained cause. The hot-day counter also carries over between cuts (FZ-03), and the cooler-capacity deadlock prevents any cut from reaching sale (FZ-01). Per-zone counters are not readable except through the `FLOWER_CUT_STATUS` alert (FZ-08). No runtime probe was performed.
