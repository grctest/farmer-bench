# 8 — Observation, durability, and profit

## Scope

`buildZoneAlerts`, ledger/NAV settlement, and invariants after Night and a year boundary; reconcile per-zone labor and revenue, repeat a cycle, and keep technical support separate from economic viability.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical 365-day opening; `F-001` two 20-ac zones |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks |
| Evidence | `source-verified` only |

## Evidence matrix

| Gate | Public tool / action | Handler | Engine / mutation | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Zone observation | `get_zone_alerts`, `get_observation` | `getZoneAlerts`; `buildObservation` | `buildZoneAlerts` emits `FLOWER_CUT_STATUS` (`cutCount`, `flowerGrade`, `vaseLifeDaysRemaining`) for zones with flower lots; `zoneBriefingAlerts` maps into observation alerts | read-only; `cutCount` is `lots.length`, not persisted `cutsThisYear` | `FLOWER_CUT_STATUS`, `ZONE_COMPLETE`, `ZONE_STRESS_ALERT`, `PEN_HEALTH_ALERT`, `WITHDRAWAL_ACTIVE` | — | `zone-observability.ts#buildZoneAlerts` (660; flower block ~745–775), `observe.ts#buildObservation` (5509), `observe-views.ts#zoneBriefingAlerts` | source-verified |
| Field/zone read observability | `get_zone_detail`, `get_field_status` | handlers | zone rows omit `cropStand.flowerCutting`, grade and soil water; whole-field row exposes `flowerCutting` only for `field.cropStand` | — | — | — | `tools/registry/observability.ts#getZoneDetail` (~1268), `#getFieldStatus` (~562) | source-verified |
| Flower cooler alerts | `get_observation` / `get_zone_alerts` | `domainObservationAlerts` | `flowerCoolerAlerts` flags unserviceable cooler (`COOLING_REQUIRED`) and full cooler (`COOLER_FULL`) | read-only | alerts with `enablingTool` | — | `observe-alerts.ts#flowerCoolerAlerts` (3011), `#domainObservationAlerts` (3418) | source-verified |
| Ledger settlement | `sell_direct`, `manage_storage`, harvest | handlers | `postLedgerEntry` posts revenue, direct labour, cooler build, cut labour (per `field:zone`, `postFlowerCutLabour`) | ledger cash == finance cash invariant | — | flower revenue rides `inventory`/`cash`; cooler asset rides `structures`/`infrastructureAssets` | `ledger.ts#postLedgerEntry` (150), `labor.ts#postFlowerCutLabour` (253), `crop-zone-commit.ts#settleZoneFlowerCutLabour` (~933) | source-verified |
| NAV / scoring | `get_nav_breakdown`, season close | `computeDetailedNav`, `scoreFarmRun` | `zoneCropValues` sums per-zone growing/perennial stands into `growingCrops`/`perennialStands`; inventory lots into `inventory`; cooler into `infrastructureAssets` | `assertNavBreakdownReconciles`; zone values recomputed each snapshot | `get_nav_breakdown` section rows | no separate `flower` NAV bucket (shared buckets) | `scoring.ts#scoreFarmRun` (1408), `#cropAssetValues` (~1577), `realism/zone-nav.ts#zoneCropValues`, `state/nav.ts#detailedNavSync` (95, test-only wrapper) | source-verified |
| Invariants | every dispatch/tick | `invokeTool` / `tick` | `assertStateInvariants` runs after every tool dispatch and tick; `assertRealismContracts` validates zone shape, flower cut ledger on zone stands (`flowerCutLedgerError`), and 1..6 zones | duplicate inventory ids, unique ledger postings, ledger-cash reconciliation | invariant-verdict domain report | — | `state/invariants.ts#assertStateInvariants` (256), `invariants-advanced-systems.ts#assertRealismContracts` (399), `#flowerCutLedgerError` (347) | source-verified |
| Night durability | clock | `tick` / agronomy Night | `advanceStoredCropQuality` decays zoned flower lots; no cooler stamp → no-cooler decay (24C/55%); `floweringHotDays` telemetry persists | cut ledger, lots, grade persist across phase/year boundaries | `FLOWER_CUT_STATUS` reflects decayed grade | value writes down with grade | `crop-quality.ts#advanceStoredCropQuality` (~1325), `tick.ts` invariant call (~122) | source-verified |
| Year boundary | clock rollover | `flowerCutCycleForYear` | resets `cutsThisYear`; lot id includes `Y${yearIndex}` so seasons do not collide; non-perennial flower stand cleared after final cut | cycle start year/day persisted and validated | — | — | `phenology.ts#flowerCutCycleForYear` (385), `crop-zones.ts#harvestZone` (~1468) | source-verified |
| Enterprise budget | `get_flower_enterprise_budget` | `flowerEnterpriseBudget` | aggregates bunch revenue, per-cut labour, cooler/packing/cull costs | `postedCuts` is `new Set(labourPostings.map(p => p.cut)).size` — ignores zone scope; `fieldCuts` only counts whole-field stands → zoned 3×4 cuts reports 4 | `flowerEnterprise` view in observation | cost stack with posting ids | `flower-enterprise.ts#flowerEnterpriseBudget` (808; `fieldCuts` ~857, `postedCuts` ~862, `cutCount` ~917) | source-verified |
| Cooler / sale reachability | `build_structure`, `hold_flowers`, `sell_direct` | handlers | `flowerCoolerCapacityGate` requires whole lot ≤ 2,400 bunches; one cooler id only; sale requires cooler holding | 20-ac zone cut ≈ 50k+ bunches; `hold_flowers` refuses `COOLER_FULL`; `sell_direct` refuses `COOLING_REQUIRED` | alerts point at hold/sell; no partial hold | no revenue path | `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (403), `#flowerCoolerCapacityGate` (564), `registry/storage.ts#holdFlowers` (1871), `registry/structures.ts` (~478) | source-verified |

## Result

**Not functional** for the end-to-end season. Observation, ledger posting, NAV zone valuation and invariants are implemented and wired, and duplicate/zone invariants would catch corruption. But the defining hold/sell leg is blocked: a realistic 20-acre zone cut yields tens of thousands of bunches, the single buildable cooler holds 2,400, `hold_flowers` refuses the whole lot, and every sale outlet requires cooler holding, so no revenue can be realised (FZ-01, Critical).

Additional defects: `flowerEnterpriseBudget.cutCount` undercounts zoned cuts (FZ-05); the per-zone cut counter/grade is only in `FLOWER_CUT_STATUS` and that alert's `cutCount` is `lots.length`, disappearing after a sale (FZ-08); zoned flower harvest leaves no cooler holding stamp, so Night decay uses the no-cooler defaults (FZ-04); and the flower heat grade branch is dead (FZ-02).

**Economic result: not established.** No fixed-seed 365-day run was executed. Source arithmetic (12,000 bunch/ac ceiling / 4 cuts × 0.82 final stand × 20 ac ≈ 49k bunches per zone cut vs 2,400-bunch cooler) shows the revenue path cannot clear the cooler gate at opening scale; no profitability claim is made either way.
