# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with fixed seed `1`.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/apiary-quality.ts#honeyGrade` | yes | yes | yes | `honeyGradeFromHiveState`; `harvestApiaryHoney`; `apiaryQuality`; observation |
| `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState` | yes | yes | yes | `honeyStateGrade` (sale); `get_apiary_quality`; observation; colony disposal |
| `src/farmbench/engine/apiary-quality.ts#buyerStanding` | yes | yes | yes | `derivedApiaryBuyerStanding`; `harvestApiaryHoney`; forced treatment; `manageBeesStanding`; `apiaryQuality` |
| `src/farmbench/engine/apiary-quality.ts#BuyerStanding` | yes | yes | yes | interface used by the above; `premiumPct` has no price reader (F-02) |
| `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` | yes | yes | yes | `sellLivestockProduct` only (`registry-livestock-sales.ts:1245`) |
| `src/farmbench/engine/apiary-quality.ts#buyerStandingPriceMultiplier` | yes | yes | yes | `buyerChannelGate`; `sellHiveColony`; `manageBeesStanding` |
| `src/farmbench/engine/apiary-quality.ts#BUYER_BAND_PREMIUM_PCT` | yes | yes | yes | `buyerStanding`; `buyerStandingPremiumPct`; `buyerStandingPriceMultiplier` |
| `src/farmbench/engine/apiary-quality.ts#harvestCapacity` | yes | yes | yes | `harvestCapacityPreview`; `harvestApiaryHoney`; observation |
| `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` | yes | yes | yes | `settledLotPriceCents`; `harvestApiaryHoney`; `honeyStateGrade`; `registry-livestock-sales.ts:1682` readout |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | `sellLivestockProduct` (`registry-livestock-sales.ts:769`); spot/direct/elevator paths |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | `sell_product` (`markets.ts:1535`); `manage_markets` (direct) |
| `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | yes | yes | yes | `manage_bees action=harvest` |
| `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked` | yes | yes | yes | `invokeApiaryTool`; `sellLivestockProduct` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `get_observation`; dispatcher observation |
| `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET` / `SALES_SLICE_PRUNE_ORDER` | yes | yes | yes | `boundSalesSlices`; prunes `credentials` (F-03) |
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | yes | `sellLivestockProduct:851-864` (F-01) |
| `src/farmbench/engine/specialty-contracts.ts#derivedApiaryBuyerStanding` | yes | yes | yes | `sellLivestockProduct`; `sellHiveColony`; `manageBeesStanding` |
| `src/farmbench/engine/specialty-contracts.ts#withDerivedApiaryStanding` | yes | yes | yes | Night apiary pass (`bees.ts:2060`) |

## `lat.md` references used

- `lat.md/livestock.md#Livestock and apiary#Apiary` — apiary, harvest, honey grading and storage.
- `lat.md/marketing-channels.md#Marketing channels` — channel pricing and standing.
- `lat.md/community-welfare.md#Community standing` — standing effects.
- `lat.md/enterprise-economics.md#Enterprise economics` — `BUYER_BAND_PREMIUM_PCT`, `buyerChannelGate` and the 500 lb cap claim (conflicts with code, F-10).

## Runtime probes (fixed seed `1`)

All probes used `createRun` + `createSession`/`invokeTool` from `src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts`; transient scripts lived under `/tmp` and were not added to the repository.

### `honey-probe2` — grade, cap, caller rejection, traceability

- Seed-1 establish: `B-001`, health 80, population 20,000, `buyerStanding: null`.
- Harvest 100 kg → 220 lb lot, lot grade A/B/C/processing = value 110,000 / 99,000 / 79,200 / 44,000c.
- `blockedNoOrigin`: sale `TRACEABILITY_INCOMPLETE`, cash 0.
- Traceable lot sale 100 lb: A 500c (cash 49,875), B 450c (44,887), C 360c (35,910), processing 200c (19,950).
- `sickHive` (health 40): harvest A, sale 450c (B).
- Watch cap: 101 lb → `BUYER_CHANNEL_CAP` `saleableLb: 100`; 100 lb → OK.
- Caller `priceCentsPerUnit: 999` → `INVALID_SALE`; caller `honeyGrade`/`buyerStanding` ignored (`ignoredCallerArgs`).
- Persisted suspended band → `BUYER_SUSPENDED`, cash 0.
- `saleableLots` honey row: `basePriceCentsPerUnit: 0`, `netQuoteCentsPerUnit: 1`, `sellable: true`.

### `honey-probe4` — standing, premium field, capacity ladder

- Valid settled pollination contracts (`settlementKind: booking`) drive `derivedApiaryBuyerStanding`.
- Year 0, 10 delivered: `manage_bees standing` score 74 (`reliable`, +2%) — preferred unreachable in year 0.
- Year 5, 10 delivered: standing 90 (`preferred`, +6%); `sell_product` with persisted band preferred (forced) paid 530c/lb (1.06) on 200 lb, cash +105,735c.
- Persisted `premiumPct` −15 and 22 both paid 6% (F-02).
- Year 5 derived preferred with persisted harvest-written watch: `sell_product` returned `BUYER_CHANNEL_CAP` band `watch`, `saleableLb: 100` (F-04).
- Forged persisted preferred on a watch-derived state: capped at 100 lb (anti-upgrade).

### `honey-probe5` — forged band and cap edges

- Forged preferred / derived watch: `BUYER_CHANNEL_CAP`, band `watch`, `saleableLb: 100`.
- Year 5 preferred: 2001 lb → `BUYER_CHANNEL_CAP` `saleableLb: 2000`; 2000 lb → OK, 530c/lb, revenue 1,060,000c, net 1,057,350c.
- `get_apiary_quality` before harvest: `buyerStanding {score: 54, band: 'watch', premiumPct: 0, inspectionFrequency: 2}`; after harvest it drops `premiumPct` and shows persisted `{score: 54, band: 'watch'}`.

### `honey-probe6` — one-day Night pass

- Seed-1 establish → harvest (100 kg) → 10 delivered contracts; 4 `endPhase` ticks in 10.8 s.
- After Night, persisted `buyerStanding` became `{score: 74, band: 'reliable', premiumPct: 2, deliveredContracts: 10}`.
- Sale 200 lb succeeded at 450c × 1.02 = 459c/lb, cash +91,570c (grade B because health drifted after the tick).

## Environment / configuration

- Seed: `1`; `bun` 1.3.14; catalog hash pinned by `createRun`.
- No live model provider was called.
- No `src/`, test, catalog, config or `lat.md/` changes were made.

## Blockers

- A full 1,460-tick (`--seed 1`) 365-day dispatcher season was not completed: measured ~2.7 s per engine tick (4 ticks / 10.8 s) → ~65 min bare. A one-day Night-close probe was used instead.
- The blocking `TRACEABILITY_INCOMPLETE` defect means a real season cannot monetise honey as the code stands.

## Implementation verification (2026-12-30)

Re-ran targeted checks after the fixes on the live tree. The original audit
evidence above is retained unchanged.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/honey-buyer-bands.test.ts` | **10 pass, 0 fail** (36 expects) — new regression suite |
| `bun test tests/unit/runner/apiary-tools.test.ts tests/unit/r86-agent2-projections.test.ts` | **19 pass, 0 fail** (101 expects) |
| `bun test tests/unit/engine/apiary-hive-sale.test.ts tests/unit/engine/apiary-hive-management.test.ts` | **20 pass, 0 fail** (179 expects) |
| `bunx biome check <10 touched src/test files>` | clean (only pre-existing warnings/info; 0 errors) |
| `lat check` | ran; pre-existing repo-wide diagnostics remain (250 errors, none from the files touched here); new `unit-engine#honey buyer bands` anchor resolves |
| `lat check sections -- lat.md` | 1 pre-existing error (`tool-plumbing.md` Land and manure paragraph); the new honey buyer bands section passes |
| `lat check md -- lat.md` | 28 pre-existing broken-link errors; none from the new buyer-band links or the new test anchor |
| `bunx tsc --noEmit` | environment-limited: timed out after 240 s (exit 124); scoped runtime tests and biome checks passed. No type error reported for touched files before the timeout |
| `bun /tmp/honey-probe-fix.ts` (seed-free one-day probe) | harvest A 220 lb, lot `origin {apiaryId:'B-001',day:1,yearIndex:0}`; observation `credentials.honeyBuyer {band:'watch',premiumPct:0,channelCapacityLb:100}`; honey row `basePriceCentsPerUnit 500`, `netQuoteCentsPerUnit 500`; `sell_product` OK with `buyerBand:'watch'`, `channelCapacityLb:100`, `honeyGrade:'A'`, `honeyGradeMultiplier:1`; 10 delivered contracts → derived `{score:90, band:'preferred', premiumPct:6}` and same-day 200 lb sale OK at 1.06 (revenue 106,000c) |
| `bun /tmp/honey-probe-fix2.ts` | `manage_bees action=standing`: `{score:90, band:'preferred', premiumPct:6, channelCapacityLb:2000, enablingTool:'sell_product', extractionBookingTool:'manage_bees action=stand_upkeep'}` |
| `bun /tmp/honey-probe-fix3.ts` | `get_apiary_quality`: `buyerStanding {score:90, band:'preferred', premiumPct:6, channelCapacityLb:2000}`; hints `sell_product`, `manage_bees action=harvest`, `manage_bees action=stand_upkeep` |
| `bun /tmp/honey-probe-sick.ts` | health 40 → harvest grade B, lot `valueCents 99,000`; `sell_product` pays 450c/lb (0.9) |

### New/changed test files

- `tests/unit/engine/honey-buyer-bands.test.ts` (new, 10 tests) — lineage, health
  grade, derived standing persistence, year-zero preferred, forged/forged
  suspension, premium mismatch, capacity ladder, observation quote/terms,
  `get_apiary_quality` derived readout.
- `tests/unit/r86-agent2-projections.test.ts` — updated the honey channel cap
  expectation from the neutral 500 lb default to the band-derived watch 100 lb.

### Remaining limitation

- A full fixed-seed 1,460-tick 365-day dispatcher season was not run (audit
  environment timing ~2.7 s/tick). This is an audit coverage limit, not a code
  defect; the fixed paths are covered by the probes and regression tests above.
