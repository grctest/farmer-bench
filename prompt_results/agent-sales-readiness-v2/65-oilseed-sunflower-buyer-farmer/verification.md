# Verification

Re-verification on 2026-12-30 against the current `src/`, `lat.md/` and
catalog tree, with fixed-seed dispatcher probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Live callers in `src/` (non-test) | Status |
|---|---|---|---|---|
| `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` | yes | yes | 22 | ok |
| `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel` | yes | yes | 19 | ok |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | 12 | ok |
| `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` | yes | yes | 11 | ok |
| `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS` | yes | yes | 3 | ok |
| `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` | yes | yes | 12 | ok |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | 32 | ok |
| `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` | yes | yes | 7 | ok |
| `src/farmbench/engine/direct-channels.ts#directSalePriceCents` | yes | yes | 6 | ok |
| `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` | yes | yes | 11 | ok |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 24 | ok |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | 3 | ok |
| `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal` | yes | yes | **0** | dead (F6) |

## Source files cited

- `src/farmbench/catalog/data/crops/sunflower.json` — present
- `src/farmbench/catalog/data/crops/sunflower_flowers.json` — present
- `src/farmbench/catalog/data/grain-handling.json` — present
- `src/farmbench/catalog/data/markets/markets.json` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/direct-channels.ts` — present
- `src/farmbench/engine/flower-enterprise.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/markets.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-views-slices.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/quotes.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` | yes |
| `lat.md/marketing-channels.md#Marketing channels#Direct channels` | yes |
| `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` | yes |
| `lat.md/core-primitives.md` | yes |
| `lat.md/crops.md#Crops and soil#Crop quality and rotation memory` | yes |

## Runtime probes

- `probes/probe-oilseed-sunflower.seed1.ts` executed on seed `1` and seed `2`;
  outputs in `probes/probe-oilseed-sunflower.seed1.output.jsonl` and
  `.seed2.output.jsonl` (18 records each).
- Seed 1 and seed 2 outputs are identical apart from `stateHash` / `navCents`
  (direction stable).
- Verified at runtime: harvest lb lot, 30 lb/bu, `oil_crush` sale at 26 c/lb
  (`cash +50,800 c`), `US No. 2` at 25 c/lb, harvested `high moisture` at
  23 c/lb, three unit-leakage rejections, ignored price/grade aliases, stale
  channel readout, standing −2.

## Summary

- Anchors checked: 13
- Missing anchors: 0
- Dead anchors: 1 (`flowerLotMassPathRefusal`) — now wired via drying.ts callers (post-fix, see below)
- Unexported anchors: 0
- lat.md references unresolved: 0
- Fixed-seed probes: passed (seed 1 and 2)
- 365-day season loop: not run (gap F10 — compute-cap blocked; bounded rollover coverage added)

## Re-verification 2026-12-31 (post-implementation)

Commands actually run against the fixed tree:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/sunflower-oil-buyer.test.ts` | PASS — 11 pass, 0 fail (47 assertions) |
| `bun test tests/unit/agent-readiness-v6-mixed-flower-oilseed-farmer.test.ts` | PASS — 11 pass, 0 fail |
| `bun test tests/unit/flowers.test.ts` | PASS — 6 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-delivery-enforcement.test.ts` | PASS — 9 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-spot-anti-mint.test.ts` | PASS — 8 pass, 0 fail |
| `bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1` | PASS — see `probes/probe-oilseed-sunflower.seed1.after.output.jsonl` |
| `bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 2` | PASS — see `probes/probe-oilseed-sunflower.seed2.after.output.jsonl` |
| `bun run catalog` | PASS — catalog check OK (`marketChannels: 9`) |
| `bunx biome check --write tests/unit/engine/sunflower-oil-buyer.test.ts` | PASS — file formatted |
| `bunx biome check src/farmbench/tools/registry/market-channels.ts src/farmbench/tools/input-schema-fallbacks.ts src/farmbench/tools/registry/observe.ts src/farmbench/engine/observe-views.ts` | Pre-existing issues only (unused imports / noShadow / pre-existing formatting); none introduced by these edits |

Observed after the fixes (seed 1, identical direction on seed 2):

- `honest oil_crush sale`: `priceCentsPerUnit: 26`, `saleUnit: lb`,
  `standing: 50 → nextStanding: 52`, `remainingCapacity: 498000`, `cashDelta: 51960`
  (the labour figure is now normalised on the 30 lb/bu basis — `40 c` — by an
  earlier audit fix; not reverted).
- `get_market_channels` after the sale: `soldToday: 2000`,
  `remainingCapacity: 498000`, `counterKey: "oil_crush:sunflower:lb:0:1"`.
- `get_market_standing`: `counterpartyStanding.oil_crush: 52`,
  `directSales: {"oil_crush:sunflower:lb:0:1": 2000}`.
- Forged caller price/unit: settles at 26 c/lb with
  `ignoredArgs: ["priceCentsPerUnit","price","unit"]`.
- Three unit-leakage rejections: `UNIT_MISMATCH` / `VALIDATION_ERROR`, cash
  delta 0, state unchanged by identity, and all now include
  `enablingTool: "get_market_channels"`.
- `get_observation`: injected sunflower lot is visible in `saleableLots` with
  `enablingTool: "sell_direct"`; `catalogues.channels.oil_crush` publishes
  `saleUnit`, `pricePremiumPct`, `dailyCapacityUnits`, `acceptedGrades`.

Unrelated pre-existing failures observed while running neighbouring suites (not
caused by these edits and not fixed here):

- `tests/unit/engine/enh-price-authority.test.ts` → "a caller price below or
  above the quote settles at the canonical quote" fails because
  `canonical * 1.5` is non-integral for an odd spot quote (451 × 1.5 = 676.5);
  the test was already written this way.
- `tests/unit/tools/registry-inventory.test.ts` → canonical tool-union list
  mismatch (other agent edits).
- `tests/unit/runner/enh-ignored-args-policy.test.ts` → 536 vs 540 rows
  (pre-existing tools without declared args).
- `tests/unit/observation-completeness-sales.test.ts` → NAV livestock bucket
  non-integer (pre-existing).

### Updated anchor status

- `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal` now has
  live callers in `src/farmbench/engine/drying.ts` (no longer a dead anchor).
- Full 365-day tick loop: not run — recorded as a compute-cap gap (F10);
  no 365/730-day sweeps are permitted by the operating instructions.
