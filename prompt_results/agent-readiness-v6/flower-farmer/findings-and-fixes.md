# Findings and fixes — cut-flower farmer

**Audit config:** seed `1` (recorded, **not executed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**; every finding below is `source-verified` (or `source-verified` arithmetic), never `runtime-probed`.

**Ranking:** Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/doc/helper drift).

| Id | Severity | Title |
| --- | --- | --- |
| FF-06 | High | Provider-facing schemas drop the crop/quantity/lot arguments of the flower sale and budget tools |
| FF-07 | High | Advertised florist and grading premiums are not cash-realizable on bunch lots |
| FF-05 | Medium | No separate flower NAV line (still open from prior audit) |

No Critical or Low findings in this pass.

---

## FF-06 — High — Provider-facing schemas drop the crop/quantity/lot arguments of the flower sale and budget tools

### Evidence (source-verified)

The exported provider schema is `tool.inputSchema`, built by `TOOL_REGISTRY` via `fallbackInputSchema` → `mutationToolArgKeys`/`readToolArgKeys` (`src/farmbench/tools/registry.ts:435`, `:392`, `:346`). Providers pass that object directly as function parameters (`src/farmbench/providers/ollama.ts:116`, `src/farmbench/providers/opencode.ts:253`), and `providerToolsForSession` maps `exportToolSchemas()` → `inputSchema` (`src/farmbench/providers/prompt.ts:1085`).

- `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:466`, no hand-written `inputSchema`) handler reads `channel`/`buyer`, `crop`/`cropId` (line 474–475), `quantity`/`qty` (580–584), `lotId`/`lot_id` (592–593). Its generated provider keys, derived from the description words, are `action, verb, channel, product, productId, product_id, certification…, deliverySlot…, priceBasis…` — **`crop`, `cropId`, `crop_id`, `quantity`, `qty`, `lotId`, `lot_id` are absent**. `productId` is *not* read by the handler, so it is not a workaround.
- `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts:600`, no hand-written `inputSchema`) handler reads `cropId`/`crop`/`crop_id` (line 608) and `quantity`/`qty` (610–614). Its generated provider keys are `action, verb, capacity…, price…, seed_lot_id, unsoldLb…` — **no crop selector and no quantity at all**. Without `cropId`, `flowerDemandHeadroom(state, '')` returns `null` and the call fails `UNKNOWN_ID` (`engine/flower-enterprise.ts#settleFloristDemand:495`).
- `get_flower_enterprise_budget` (`diversification.ts:563`) handler reads `cropId`/`crop_id` (line 576); its read-tool schema keeps only `READ_ARG_ALLOWLIST` keys, so **`cropId` is absent** — an agent can only fetch the aggregate two-crop view.

Root cause: `fallbackArgKeysFor` includes these keys via `COMMON_TOOL_ARG_KEYS`, but `mutationToolArgKeys` drops any key whose words are not in the tool description, and `readToolArgKeys` drops non-allowlisted keys; none of the three tools is in `REQUIRED_TOOL_ARGS` (`registry.ts:491`) nor has a hand-written `inputSchema`. Dispatch validation still accepts the keys through the broad `validationInputSchema` (`tool-validation.ts:290`), so the defect is provider-surface only — but decisive for a schema-conforming agent. `CORE_TOOL_ARGUMENTS` and `EXPANSION_TOOL_NAMES` (`providers/prompt.ts:159,236`) do not compensate for these tools.

### Exact fix

1. In `src/farmbench/tools/registry/market-channels.ts`, give `sell_direct` a hand-written `inputSchema` (properties, `additionalProperties: false`) admitting exactly the handler-read aliases: `channel`/`buyer`/`buyerId`, `crop`/`cropId`/`crop_id`, `quantity`/`qty`, `lotId`/`lot_id`, `dry_run`; keep price keys echo-only.
2. In `src/farmbench/tools/registry/diversification.ts`, do the same for `settle_florist_demand` (`cropId`/`crop`/`crop_id`, `quantity`/`qty`) and `get_flower_enterprise_budget` (`cropId`/`crop_id`, `yearIndex`/`year_index`).
3. Alternatively/additionally add these tools to `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts:491` with groups `[['crop','cropId','crop_id'], ['channel','buyer']]` for `sell_direct` and `[['cropId','crop','crop_id']]` for `settle_florist_demand`, so `withRequiredArgs` (registry.ts:738) projects the keys into the provider schema; ensure `canonicalizeProviderSchema` keeps at least one alias spelling.
4. Register `settle_florist_demand` and `sell_direct` handler-key surfaces in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (and `AUDITED_TOOL_ARG_KEYS` with `honoured` disposition) so the ignored-argument policy classifies them as honoured.

### Regression scenarios

- **Positive:** `providerToolsForSession(session)` returns an `inputSchema` for `sell_direct` containing `crop`/`crop_id`, `quantity`, `lotId` and for `settle_florist_demand` containing `cropId`/`crop_id`, `quantity`; a schema-conforming call `{channel:'florist_direct', crop:'cut_flowers', quantity:120, lotId:<bunch lot>}` settles a florist sale and mutates cash/inventory; `get_flower_enterprise_budget({cropId:'cut_flowers'})` returns a single-crop budget.
- **Negative:** an empty `sell_direct`/`settle_florist_demand` call fails at `validateToolArgs` with named required paths (not a domain `UNKNOWN_ID`); a caller `priceCents`/`grade` key is still echoed in `ignoredArgs` and never changes payable cash; a cull lot still cannot settle through `florist_direct`.

---

## FF-07 — High — Advertised florist and grading premiums are not cash-realizable on bunch lots

### Evidence (source-verified arithmetic)

- Catalog advertises `florist_direct` at `price_premium_pct: 18` and the `flower_grading` line at `valuePremiumPct: 15` (`catalog/data/markets/markets.json:106`, `engine/postharvest.ts#POSTHARVEST_LINES:98`). `get_market_channels` publishes the premium to the agent.
- `sell_direct` computes `channelPrice = directSalePriceCents(basePrice, channelPremiumPct(channel.price_premium_pct), standing)` (`market-channels.ts:1192-1196`) and passes it as `marketPriceCentsPerUnit` to `settledLotPriceCents` together with `valueCents: lot.valueCents` (`market-channels.ts:1204-1222`). `settleFloristDemand` likewise passes `valueCents` derived from `lot.valueCents` and `marketPriceCentsPerUnit = marketPriceForLot(...)` (`flower-enterprise.ts:556-569`).
- `settledLotPriceCents` sets payable = `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` whenever `bookValueIsCostBasisOnly` is false (`market-sale-paths.ts:694-698`), and that flag is true only for `processed_*` crop ids or an explicit flag (`:556-559`). Flower lots have productId `cut_flowers`/`sunflower_flowers` (or a graded derivative still keyed to that crop), so the flag is false.
- `settledValueCentsPerUnit = round(lot.valueCents/quantity)` (`:655`). `harvestToInventory` sets `valueCents = quantity × valueCentsPerUnit` (`harvest.ts:905-908`), where the flower `valueCentsPerUnit = base_price × quality.valueFactor × flowerCutHoursValueFactor` (`crop-completion.ts:1584-1590`) and `flowerCutHoursValueFactor ∈ [0.5, 1]` (`labor.ts:207-215`). Therefore booked value per bunch ≤ base price, while `channelPrice = basePrice × 1.18 × standing/100` (standing up to 100 → 1.18× base). `min(booked, gradeAdjusted channelPrice)` = booked value, so **the 18% premium never reaches cash** on raw lots (and the 15% grading stamp is likewise only a book value unless it pushes booked value above the quote, which requires the other factors to be ≥1). The cull channel's -60% discount still binds because it lowers the quote below booked value.
- Economic consequence: `flowerEnterpriseBudget.revenueCents` is read from `crop_sales` ledger credits (`flower-enterprise.ts#salePostings` 223–251), so it reflects the capped payable, not the premium; the premium posts instead to `other_income` in `processHarvestLot` (`postharvest.ts:684-697`), inflating NAV/inventory without cash (the GHV6-06 pattern).

### Exact fix

1. In `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, treat flower bunches like finished goods at the cap: extend `bookValueIsCostBasisOnly` (`:556`) to include `isFlowerLot`-style detection (import `isFlowerLot`/`FLOWER_SALE_UNIT` from `flower-contract.ts`) or accept a `bookValueIsCostBasisOnly: true` flag, so payable is the grade-adjusted quote rather than `min(booked, quote)`.
2. In `src/farmbench/tools/registry/market-channels.ts#sell_direct` (`:1204`) and `src/farmbench/tools/registry/diversification.ts#settle_florist_demand` (`:560`), pass `bookValueIsCostBasisOnly: true` for lots whose `unit === FLOWER_SALE_UNIT` / `isFlowerLot(lot)`, keeping booked value as cost basis only.
3. Remove or reconcile the `other_income` premium posting at `src/farmbench/engine/postharvest.ts:684-697` for `flower_grading` so NAV inventory does not carry a premium that no outlet can realize; price the graded flower lot from the grade-adjusted florist quote instead.
4. Verify `settledLotPriceCents` still applies grade haircuts and cull refusal through the same choke point; caller price keys remain ignored.

### Regression scenarios

- **Positive:** a `florist_a` cut-flower bunch lot with booked value 500c and a `florist_direct` grade-adjusted quote of ~767c settles at the quote (≈767c), cash and `crop_sales` ledger credit increase by that amount, and `get_flower_enterprise_budget` reports the realized premium in `revenueCents`; a graded flower lot realizes the 15% grading premium only through the sale quote, not a free `other_income` stamp.
- **Negative:** a `cull` lot still settles zero through `florist_direct` and clears only via `flower_cull`/paid disposal at 25c/bunch; a caller `priceCents`/`grade` key never raises payable; a non-flower grain lot keeps the existing `min(booked, quote)` behavior (no regression to grain settlement).

---

## FF-05 — Medium — No separate flower NAV line (still open from prior audit)

### Evidence (source-verified)

`NavBreakdown` (`src/farmbench/engine/scoring.ts:63-109`) has buckets `cash, inventory, machinery, structures, livestock, apiary, growingCrops, perennialStands, land, receivables, prepaidExpenses, coopEquity` and several optional enterprise buckets, but **no flower bucket**. `NAV_BUCKET_BASES` (`:122-155`) and `NAV_BUCKET_PRODUCERS` (`:193-244`) likewise have no flower entry. `computeNav` (`:1032`) sums flower inventory lots into the shared `inventory` bucket (`:771-803`) and flower stands into `growingCrops` (via `growingCropValueCents`, which multiplies repeat-cut flowers by remaining cuts, `crop-valuation.ts#growingCropValueCents`, `lat.md/scoring.md:21`). `detailedNavSync` (`src/farmbench/engine/state/nav.ts:84`) → `computeDetailedNav` (`scoring.ts:1922-1930`) exposes `DetailedNavBreakdown` with zone/lot/head lines but no flower line. `assertHistoryAndGradedLots`/`assertStateInvariants` have no flower NAV seam. The `flowerEnterpriseBudget` margin (`flower-enterprise.ts:793`) is an observation, not a scored bucket.

This is the still-open item carried from the prior audit; confirmed at its current owner in this pass. It is Medium, not High: flower value is not lost (it rides `inventory`/`growingCrops`), but the enterprise's assets, cooler capital, cut labour liability and cull loss are not separately visible in terminal NAV, which impairs observability and scoring attribution.

### Exact fix

1. Add `flowers?: number` to `NavBreakdown` (`src/farmbench/engine/scoring.ts:63`) with basis `'basis'` in `NAV_BUCKET_BASES` (`:122`) and a producer in `NAV_BUCKET_PRODUCERS` (`:193`) whose seam names `state.inventory` bunch lots + `field.cropStand.flowerCutting` remaining cuts + derived cooler/cut-labour lines.
2. Populate it in `computeNav`/`assembleNav` (`:771-960`) from flower-bunch lots and remaining-cut growing value, and reconcile `total` unchanged (the new bucket is a slice of existing `inventory` + `growingCrops`, not a new asset). Keep the 0.85 growing haircut authority in scoring.
3. Add a `flowerNavCents` line to `DetailedNavBreakdown` (`scoring.ts:1885`, `computeDetailedNav :1922`) and surface it through `detailedNavSync` (`src/farmbench/engine/state/nav.ts:84`) and `get_observation`.
4. Add an invariant seam in `src/farmbench/engine/state/invariants-extra.ts` asserting `flowers === Σ flower lot value + Σ remaining-cut stand value` and that it is ≤ `inventory + growingCrops`.

### Regression scenarios

- **Positive:** on a farm with two flower bunch lots and one partially-cut stand, `detailedNavSync(state).flowerNavCents` equals the sum of the flower lot values plus remaining-cut growing value, `total` reconciles to `computeNav(state).total`, and `get_observation` publishes the flower NAV line with basis `basis`.
- **Negative:** a no-flower farm reports `flowerNavCents = 0` (or omitted) and its terminal NAV/profit is bit-identical to today's; a forced-liquidation basis still applies the existing inventory/growing haircuts to the flower value (no double count).

---

## Resolved since prior audit (source-verified; NOT re-reported as open)

Each item below was checked against current `src/farmbench`; the prior audit's line numbers were leads only.

| Prior id | Resolution confirmed at current symbol | Evidence |
| --- | --- | --- |
| AUD-01 | Flower enterprise implemented end-to-end: `FLOWER_CROP_IDS`, `engine/flower-contract.ts`, `engine/crop-completion.ts#applyFlowerHarvestCompletion`, `florist_direct`/`flower_cull` channels. | `catalog/schemas.ts:69`; `flower-contract.ts:1-185`; `crop-completion.ts:1380`; `markets.json:101-132` |
| AUD-02 (heat-rule half) | `floweringHeatGroup` routes both flower ids into `FLOWERING_HEAT_RULES`, which has `cut_flowers` and `sunflower_flowers` entries; `flowerHarvestGrade` applies the band. | `crop-zones.ts#floweringHeatGroup:1744,1776-1777`; `timing-curves.ts#FLOWERING_HEAT_RULES:585,657,666`; `flower-quality.ts#flowerHarvestGrade:56` |
| FF-03 | Cull outlet live: `flower_cull` channel (cull-only, -60%) and `disposeFlowerLot` wired to value-added/community/market channels; mass paths refuse bunches via `flowerLotMassPathRefusal`. | `markets.json:118-132`; `flower-enterprise.ts#disposeFlowerLot:680`, `#flowerLotMassPathRefusal:61`; `registry/market-channels.ts:234,704-783` |
| FF-04 | Cooler gate live: `flowerCoolingGate`/`flowerCoolerCapacityGate` gate holding, harvest completion and `sell_direct`, with `build_structure`/`repair_structure` enabling hints. | `infrastructure-assets.ts#flowerCoolingGate:435`, `#flowerCoolerCapacityGate:506`; `crop-completion.ts:1459-1492`; `registry/market-channels.ts:799-813` |
| AUD-03 | `buyerStandingBlock` gates direct sales; standing/capacity reads share `directSalesCounterKey`. | `buyer-standing.ts#buyerStandingBlock:222`; `market-channels.ts:490`; `direct-channels.ts#directSalesCounterKey` |
| HI-04 | Both flower ids in `TRANSPLANT_CROPS`, so `raise_transplants`/`plant_transplants` are compatible. | `transplants.ts#TRANSPLANT_CROPS:18,51,59` |

These are confirmed resolved; no regression scenario is filed against them here. FF-05 remains the only historically open item and is filed above at its current owner.
