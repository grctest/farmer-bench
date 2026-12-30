# Verification

Re-verified on 2026-12-30 against the current `src/`, catalog and `lat.md/` tree, with
fixed-seed dispatcher probes (`--seed 1`; seed 2 direction check).

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller chain |
|---|---|---|---|
| `grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes | `grade-discounts.ts#gradeDiscountRate`; `market-sale-paths.ts#qualityAdjustedPriceCents` / `#gradeMultiplier`; `flower-quality.ts#persistedFlowerSaleGrade` (via `GRADE_DISCOUNTS` in `crop-quality.ts`) |
| `grade-discounts.ts#DEFAULT_GRADE_DISCOUNT` | yes | yes | `grade-discounts.ts#gradeDiscountResolution` / `worstGrade`; `market-sale-paths.ts#gradeDiscountRate` |
| `market-sale-paths.ts#settledLotPriceCents` | yes | yes | `market-channels.ts:1305` (`sell_direct`), `flower-enterprise.ts:575` (`settleFloristDemand`), `markets.ts:891`, `markets-tool-sell-spot.ts:652`, `markets-specialty.ts:1395`, `logistics.ts:1886`, `animal-enterprises.ts:1710`, `registry-livestock-sales.ts:769`, `lease-engine.ts:157` |
| `market-sale-paths.ts#qualityAdjustedPriceCents` | yes | yes | `market-sale-paths.ts:742` (inside `settledLotPriceCents`), `marketing-contracts.ts:1415`, `tools/registry/markets.ts:223` |
| `market-sale-paths.ts#gradeMultiplier` | yes | yes | `value-added-processing.ts:1133`, `animal-enterprises.ts:266,362`, `markets.ts:2194,2504`, `registry-livestock-sales.ts:250,1682`, `observe-alerts.ts:5403` |
| `manure-storage.ts#buildCompostPile` | yes | yes | `tools/registry/manure-storage.ts:308` (`manage_manure case 'pile'`) — only caller; no flower-cull caller |
| `manure-storage.ts#COMPOST_FINISHED_SHARE` | yes | yes | `buildCompostPile` line 915 (`finishedKg = floor(feedstockKg * 0.55)`) |
| `manure-storage.ts#COMPOST_TURNS_REQUIRED` / `#COMPOST_CURE_DAYS` | yes | yes | `advanceManureStorageNight` / `turnCompost` / `manureAlerts` |
| `waste-system.ts#WASTE_DUTY_KINDS` | yes | yes | `tools/registry/operations.ts:256` (`collect_waste`), `automation.ts:514` |
| `waste-system.ts#WasteDutyKind` | yes | yes | type of `DUTY_COST_CENTS` (107), `wasteDutyCostCents` (176), `chargeWasteDuty` (190) |
| `waste-system.ts#chargeWasteDuty` | yes | yes | `operations.ts:303` (`collect_waste`), `operations.ts:456` (`contain_spill`), `waste-system.ts:724` (Night inspection) |
| `waste-system.ts#wasteStandingHit` | yes | yes | `waste-system.ts:1105` (`wasteInspectionOutcome`); `public/engine.ts:964` |
| `waste-system.ts#expiredProductApplied` | yes | yes | `waste-system.ts` Night/expiry path; no flower branch |
| `food-safety.ts#lotConsumptionBlock` | yes | yes | `market-channels.ts:935` (`sell_direct`), `markets-tool-sell-spot.ts:446`, `markets.ts:1193`, `community.ts:1497` (`donate`), `animal-enterprises.ts:1638`, `waste-system.ts:1022`, `observe-alerts.ts:3006`, `food-safety.ts:1031` |
| `food-safety.ts#UNSOUND_LOT_GRADES` | yes | yes | `food-safety.ts:644` (`lotGradeHoldQuarantineBlock`), `quotes.ts:368` (`unsoundOnly`), `value-added-processing.ts:993`, `waste-system.ts:993` |
| `food-safety.ts#traceabilityComplete` | yes | yes | `food-safety.ts:393,509,945`, `quotes.ts:678`, `observe-views.ts:1821`, `w3-read-tools.ts:456` |
| `community.ts#deriveDonationTransferId` | yes | yes | `tools/registry/community.ts:1459` (product), `:1594` (cash) |
| `community.ts#resolveDonationLot` | yes | yes | `tools/registry/community.ts:1448` (`donate`) |
| `community.ts#foodBankIntakeOf` | yes | yes | `tools/registry/community.ts:333,364`; `community.ts:332` (`resetFoodBankIntake`) |
| `observe.ts#buildObservation` | yes | yes | `observe.ts:1144` / API adapters; `observe-views.ts#buildSalesObservationSlices` called at `:7998` |
| `tools/input-schema-fallbacks.ts` | yes | yes | schema fallback registry; used by dispatcher validation (observed `VALIDATION_ERROR`s) |

## Catalog and tool wiring

- `markets.json` has `florist_direct` and `flower_cull` for `cut_flowers`/`sunflower_flowers`
  in `bunch` units; `accepted_grades` for `flower_cull` is `["cull"]`.
- `get_market_channels` marks `flower_cull` `gateSatisfied: false`
  (`gateRefusal.authority: food-safety`).
- No flower-cull product record and no compost feedstock record exist; only
  `soil_amendment.json` product `compost` (finished compost).
- `manage_manure`, `collect_waste`, `sell_direct`, `manage_storage`, `donate` are the
  live disposal-adjacent tools; none accepts a flower-cull feedstock or a `flower_cull`
  waste duty.

## Fixed-seed dispatcher evidence

Commands run (from repo root):

```sh
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe3.ts
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe4.ts
bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe5.ts
bun /tmp/flower_audit_probe.ts
bun /tmp/flower_gate_probe.ts
bun /tmp/obs_probe.ts
bun /tmp/seed2_probe.ts
```

Key seed-1 results (all via `createRun({ seed: '1' })` + `invokeTool`):

- `sound_honest_seed1`: build `-400,000`; sale `revenueCents 27,650`,
  `labourCents 3,000`, final cash `9,624,650`, inventory `100 → 50`, standing 50→48.
- `sound_forged_seed1`: identical final cash/inventory/standing; `ignoredArgs`
  `["priceCentsPerUnit","price","grade"]`.
- `cull_channel_after_cooler_seed1`: `UNSOUND_LOT`, `payableCents 0`, cash unchanged,
  inventory `100`.
- `cull_channel_stale_sound_stamp_cull_snapshot`: `OK`, `priceCentsPerUnit 159`,
  revenue `7,950`, cash `+7,950`, inventory `100 → 50`.
- `donate_cull_seed1`: `OK`, cash `-2,500`, lot removed, donation standing `{}`.
- `one_night_with_cull`: cash delta `-140,653` (same as control), `wasteState: null`,
  only new notice `FLOWER_EXPIRED`, cull lot survives.
- `compost_feedstock_seed1`: flower-lot pile args → `VALIDATION_ERROR`; manure-only pile
  → `COMPOST-0-2-0`.
- `collect_waste` with `duty: "flower_cull"` → `VALIDATION_ERROR` with allowed generic
  duties (no flower duty).
- Seed 2 (`/tmp/seed2_probe.ts`): sound sale 553 c/bunch, `+24,650` sale cash; cull
  channel `UNSOUND_LOT`, `payableCents 0`.

## Gaps

- Full 365-day fixed-seed season loop not run (time-capped per operational instruction).
  Recorded as a blocker in `stage-8-settlement-evidence.md`.
- The stale-stamp / cull-snapshot grade probe uses a directly constructed lot state;
  natural harvest and Night paths keep both labels in sync, so F4 is a defensive seam
  gap rather than an observed natural season trajectory.
