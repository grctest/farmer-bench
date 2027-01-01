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

## Implementation verification (2026-12-31)

All commands run from `/workspace/farmer-bench`. Only narrow, touched-file checks were
run per the task instructions.

### Regression test (new)

- `bun test tests/unit/agent-sales-readiness-v2-flower-cull-compost-farmer.test.ts`
  — **13 pass, 0 fail** (54 expect calls). Covers F1/F10 (cull outlet gate + no-cooler
  sale), F4 (stale cull snapshot blocked), F2 (flower-cull compost windrow), F3/F8
  (collect_waste flower_cull, dispose_flower_lot disposal + compost), F6 (donate refusal),
  F7 (observation quote 159, saleChannel flower_cull, waste/foodSafety/flowerDisposition),
  D1 (Night succeeds, FLOWER_CULL_WASTE, FLOWER_EXPIRED enablingTool), F9 (lens
  non-proxy, seed 1 `pass: true`, `deltaCents: 21900`).

### Existing targeted tests

- `bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` — 5 pass.
- `bun test tests/unit/engine/enh-flower-night-notices.test.ts` — 3 pass.
- `bun test tests/unit/flowers.test.ts` — 6 pass.
- `bun test tests/unit/engine/manure-application.test.ts` — 4 pass.
- `bun test tests/unit/agent-sales-readiness-v2-direct-channel.test.ts` — 8 pass.
- `bun test tests/unit/engine/manure-storage.test.ts` — 13 pass.
- `bun test tests/unit/engine/id-uniqueness-report.test.ts` — 6 pass.
- `bun test tests/unit/agent-readiness-v6-mixed-flower-oilseed-farmer.test.ts` — 11 pass.

### Formatting and docs

- `bunx biome check <all 18 touched src files + new test>` — no errors (19 pre-existing
  warnings in `market-channels.ts`).
- `bunx lat check` — 288 pre-existing errors; the first run flagged our one new link
  (`#sell_direct` is not a symbol), which was corrected to
  `#marketChannelsToolEntries`; the re-run reports no errors from
  `lat.md/flowers.md`, `lat.md/environmental-systems.md` or
  `lat.md/community-welfare.md`.

### Environment-limited checks

- `bun run types` and `bunx tsc --noEmit -p tsconfig.scoped.json` were killed after
  ~160 s and ~100 s respectively without output (whole-repo/`observe.ts` type checking
  is too slow in this environment). Runtime tests exercise every changed type path.
- `bun test tests/flower-cooler.test.ts` fails at module load with a pre-existing
  circular-import error (`WOOL_LB_PER_SHEEP_SHEARING` before initialization in
  `animal-enterprises.ts:80`), unrelated to the touched files; `crop-completion.ts`
  reproduces it standalone. `tests/unit/engine/enh-slice-17.test.ts` has 3 unrelated
  pre-existing failures (certification audit phase, donation standing cap) while its
  F3 donation-disposal tests pass.
- The literal 365-day season loop was not run (time budget). The 1-day lens and the
  per-stage fixed-seed probes cover the settlement mechanics.

### Stale reference artifact

- `docs/reference/scripted-year-baseline.json` still stores the old proxy record for
  `60-flower-cull-compost-farmer` (seed 3, `proxy: true`, `deltaCents: 15960`). It was
  not regenerated (`bun run reference:year` is forbidden by the task instructions). A
  future recomputation must refresh that record; the lane's metric stays `cash` and the
  careful > control ordering is preserved.
