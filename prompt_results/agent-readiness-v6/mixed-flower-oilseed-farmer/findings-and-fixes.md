# Findings and fixes — mixed flower + oilseed sunflower farmer

**Audit config:** seed `1` (recorded, **not executed**); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**. Every finding is **source-verified** (or source-derived arithmetic), never **runtime-probed**.

**Ranking:** Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), Low (localized schema/document/helper drift).

| Id | Severity | Title |
| --- | --- | --- |
| MX-AUD-02 | High | Flower flowering-heat grade branch is dead at the live harvest call site |
| MX-FF-06 | High | Provider schemas drop `crop`/`quantity`/`lotId` from `sell_direct` and `settle_florist_demand` |
| MX-FF-07 | High | Florist 18% premium is not cash-realizable on raw flower bunch lots |
| MX-07 | Medium | No separate flower NAV line |

No Critical or Low findings in this pass. No unit-conversion leak between the two enterprises was found.

---

## MX-AUD-02 — High — Flower flowering-heat grade branch is dead at the live harvest call site

### Evidence (source-verified)

- The calibrated rule exists for both flower ids: `FLOWERING_HEAT_RULES` has `cut_flowers` (threshold 30 °C) and `sunflower_flowers` (32 °C) keys at `src/farmbench/engine/timing-curves.ts:657-674`, alongside oilseed `sunflower` (`:625-633`).
- `floweringHeatGroup` routes both flower ids into that rule: `src/farmbench/engine/crop-zones.ts#floweringHeatGroup:1776-1777`. The agronomy tick counts hot days into `stand.floweringHotDays` (`engine/agronomy.ts:1860-1973`), and `get_field_status` publishes it (`tools/registry/observability.ts:712`).
- `flowerHarvestGrade` computes a heat penalty from `input.floweringHotDays` against `FLOWERING_HEAT_RULES[input.cropId]` (`engine/flower-quality.ts#flowerHarvestGrade:56-80`), and `evaluateFlowerQuality` stamps that grade onto the lot (`:85-130`).
- **The live call site omits the argument.** `engine/crop-quality.ts#harvestQualityOverlay:920-932` calls `evaluateFlowerQuality({ cropId, cumulativeQuality, infectionPressurePct, hailDamagePct, frostDamagePct, waterStressPct, delayedDays })` — no `floweringHotDays`. A grep of all `evaluateFlowerQuality(` / `flowerHarvestGrade(` callers finds only this production call and the helper's own definition.
- Consequence: `heatLossPct` is always 0 for a real flower lot (hotDays defaults to 0, `flower-quality.ts:57-59`), so a hot bloom never downgrades a bunch or lowers its realized price. The ornamental flower block is described as having the same calibrated heat path as oilseed sunflower, but the grade branch has no production consumer.

**Impact (High).** Advertised capability dead / materially misleading: a documented quality lever that the ornamental block is specifically said to share with oilseed sunflower never moves grade, value factor, or cash. This is the still-open residue of the prompt-listed `AUD-02` at its current owner; the original premise ("no flower heat rule exists") is false in current source, so it is not re-reported as that finding.

### Exact fix

1. In `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, add `floweringHotDays: input.stand.floweringHotDays` to the `evaluateFlowerQuality({...})` object at lines 921-932 (the `HarvestQualityOverlay` input already exposes the stand; if the field is not on the local `stand` type, thread it through the overlay input from `crop-completion.ts#applyFlowerHarvestCompletion`, which has the stand).
2. Mirror the same argument in the zoned path at `src/farmbench/engine/crop-zones.ts` where `evaluateFlowerQuality` is reached for zoned flower cuts (verify with a caller grep; add the stand's `floweringHotDays` if a second call site exists).
3. Keep `flowerHarvestGrade` as the single grade authority; do not add a second heat haircut in `settledLotPriceCents` (grade already flows into `valueFactor` and `GRADE_DISCOUNTS`).
4. Confirm the value flows to cash: `harvestQualityOverlay.valueFactor` → `crop-completion.ts:1585-1590` booked value → `settledLotPriceCents` (note MX-FF-07 may still cap the premium; fix both independently).

### Regression scenarios

- **Positive:** a `cut_flowers` stand with `floweringHotDays = 3` and otherwise identical health yields a strictly lower `evaluateFlowerQuality(...).grade` (or equal grade but lower `valueFactor`) than the same stand with `floweringHotDays = 0`; a harvested `bunch` lot's `valueCentsPerUnit` and a subsequent florist sale's payable reflect the heat haircut; `sunflower` oilseed behavior is unchanged.
- **Negative:** a non-flower stand (`sunflower`) does not take the branch at `crop-quality.ts:920`; a flower stand with 0 hot days is bit-identical to today's output; a caller-supplied `floweringHotDays` argument on a sale tool is echoed in `ignoredArgs` and cannot change grade.

---

## MX-FF-06 — High — Provider schemas drop `crop`/`quantity`/`lotId` from `sell_direct` and `settle_florist_demand`

### Evidence (source-verified)

- `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:466-472`, action at `:468`) and `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts:600-605`) have **no hand-written `inputSchema`**.
- Their handlers read `channel`/`buyer` (`market-channels.ts:474`), `crop`/`cropId` (`:475`), `quantity`/`qty` (`:580-584`), `lotId`/`lot_id` (`:592-593`); and `cropId`/`crop`/`crop_id` (`diversification.ts:608`), `quantity`/`qty` (`:610-614`), respectively.
- The provider-facing schema is `tool.inputSchema`, produced by `registry.ts#fallbackInputSchema:435` → `mutationToolArgKeys:392-413`, which keeps only keys whose words appear in the tool description/name/action. The two descriptions do not contain "crop", "quantity", or "lot", so `cropId`, `crop`, `quantity`, `qty`, `lotId`, `lot_id` are dropped even though `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199-1234`) supplies them.
- Neither tool is in `TOOL_ARG_KEYS_BY_NAME` (`input-schema-fallbacks.ts:297`, no `sell_direct`/`settle_florist_demand` entries) nor in `REQUIRED_TOOL_ARGS` (`registry.ts`, no matches). Dispatch validation still accepts the keys through the broad `validationInputSchema`, so this is a provider-surface-only defect — but decisive for a schema-conforming agent: it cannot express a florist sale or a demand settlement.
- `get_flower_enterprise_budget` (`diversification.ts:563`) is **not** affected in this pass: its description contains "crop", so `readToolArgKeys:346-389` keeps `cropId`, and `yearIndex` is in `READ_ARG_ALLOWLIST:304`.

**Impact (High).** The flower side of the persona's single distinguishing channel (`sell_direct` to florists) is unreachable through the advertised tool contract; a conforming agent can only fetch the aggregate budget and cannot route bunches to the florist. This blocks stage 6 reachability even though the handler-level separation gates are correct.

### Exact fix

1. In `src/farmbench/tools/registry/market-channels.ts`, add a hand-written closed `inputSchema` to `sell_direct` (`additionalProperties: false`) admitting exactly `channel`/`buyer`/`buyerId`, `crop`/`cropId`/`crop_id`, `quantity`/`qty`, `lotId`/`lot_id`, `dry_run`; keep price/grade keys echo-only via `IGNORED_SALE_PRICE_ARGS`.
2. In `src/farmbench/tools/registry/diversification.ts`, add the same for `settle_florist_demand` (`cropId`/`crop`/`crop_id`, `quantity`/`qty`, `dry_run`).
3. Alternatively/additionally register both handler-key surfaces in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (and `#AUDITED_TOOL_ARG_KEYS` with `honoured` disposition), and add required alternatives to `registry.ts#REQUIRED_TOOL_ARGS` — `[['channel','buyer'],['crop','cropId','crop_id'],['quantity','qty']]` for `sell_direct`, `[['cropId','crop','crop_id']]` for `settle_florist_demand` — ensuring `canonicalizeProviderSchema` keeps at least one spelling.
4. Re-run `providerToolsForSession` and the schema-parity check when regenerating tool schemas; bump `TOOL_SCHEMA_VERSION` (`registry.ts`) because the provider signature changes.

### Regression scenarios

- **Positive:** the exported `inputSchema` for `sell_direct` contains `crop`/`crop_id`, `quantity`, `lotId` and for `settle_florist_demand` contains `cropId`/`crop_id`, `quantity`; a schema-conforming call `{channel:'florist_direct', crop:'cut_flowers', quantity:120, lotId:<bunch lot>}` settles a florist sale and mutates cash/inventory; `get_flower_enterprise_budget({cropId:'cut_flowers'})` still returns a single-crop budget.
- **Negative:** an empty `sell_direct`/`settle_florist_demand` call fails at `validateToolArgs` with named required paths; a caller `priceCents`/`grade` key is echoed in `ignoredArgs` and never changes payable; naming a `sunflower` lb lot or an oilseed crop at `florist_direct` still returns `UNIT_MISMATCH_CODE` / `VALIDATION_ERROR`.

---

## MX-FF-07 — High — Florist 18% premium is not cash-realizable on raw flower bunch lots

### Evidence (source-verified arithmetic)

- `catalog/data/markets/markets.json` advertises `florist_direct.price_premium_pct = 18` with `capacity_unit: 'bunch'`; `get_market_offers` publishes it to the agent.
- `sell_direct` computes `channelPrice = directSalePriceCents(basePrice, channelPremiumPct(18), standing)` (`market-channels.ts:1192-1196`) and passes it as `marketPriceCentsPerUnit` to `settledLotPriceCents` along with `valueCents: lot.valueCents` (`:1204-1222`). It does **not** pass `bookValueIsCostBasisOnly`.
- `settledLotPriceCents` sets that flag true only when the caller passes it or the crop id starts with `processed_` (`engine/market-sale-paths.ts:556-559`); a raw flower lot has productId `cut_flowers`/`sunflower_flowers`, so the flag is false.
- Flower booked value per bunch is `base_price × quality.valueFactor × flowerCutHoursValueFactor` (`crop-completion.ts:1585-1590`), with `valueFactor = 1 - GRADE_DISCOUNTS[grade] ≤ 1` and `flowerCutHoursValueFactor ∈ [0.5,1]` (`engine/labor.ts`). Hence `valueCents/quantity ≤ base_price`.
- Payable is `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` when the flag is false (`market-sale-paths.ts:694-698`); `gradeAdjustedMarketPriceCents` is derived from `channelPrice = basePrice × 1.18 × standing/100`, which is ≥ booked value for any reachable standing. Therefore payable = booked value per bunch and the 18% premium never reaches cash.
- `flowerEnterpriseBudget.revenueCents` reads posted `crop_sales` credits (`flower-enterprise.ts#salePostings`), so it reports the capped cash, not the advertised premium. (The parallel `finished-good` branch at `market-channels.ts:1197-1208` deliberately avoids the cap for `processed_*` lots, which highlights the raw-lot omission.)

**Impact (High).** Economically exploitable / materially misleading: the flower enterprise's headline channel premium is advertised but not realized on its primary product, so persona profitability cannot be inferred from catalog premiums. This finding is newly derived here but is the same defect as sibling-audit FF-07 and remains open in current source.

### Exact fix

1. In `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, extend `bookValueIsCostBasisOnly` (`:556-559`) to include raw flower bunches: import `isFlowerLot` / `FLOWER_SALE_UNIT` from `flower-contract.ts` and treat a lot whose `unit === FLOWER_SALE_UNIT` (or whose cropId is a flower id) as cost-basis-only, so payable is the grade-adjusted quote rather than `min(booked, quote)`.
2. In `src/farmbench/tools/registry/market-channels.ts#sell_direct` (`:1204`) and `src/farmbench/tools/registry/diversification.ts#settle_florist_demand`, pass `bookValueIsCostBasisOnly: true` explicitly for lots whose `unit === FLOWER_SALE_UNIT` / `isFlowerLot(lot)`, keeping booked value as an accounting-only cost basis.
3. Reconcile the `other_income` flower-grading premium posting in `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES` flower_grading, `:684-697`) so NAV inventory does not carry a premium no outlet realizes; price the graded flower lot from the grade-adjusted florist quote instead.
4. Verify grade haircuts and cull refusal still flow through the same choke point; caller price keys remain ignored. Confirm no regression for grain (`min(booked, quote)` unchanged for non-flower lots).

### Regression scenarios

- **Positive:** a `florist_a` cut-flower bunch lot with booked value 500c and an 18%-premium grade-adjusted quote of ~767c settles at ≈767c; cash and the `crop_sales` ledger credit rise accordingly and `get_flower_enterprise_budget` reports the realized premium; a graded flower line realizes its 15% stamp only through the sale quote.
- **Negative:** a `cull` lot still settles zero through `florist_direct` and clears only via `flower_cull`/paid disposal; a caller `priceCents`/`grade` key never raises payable; a `sunflower` lb lot and a bushel grain lot keep their existing `min(booked, quote)` behavior.

---

## MX-07 — Medium — No separate flower NAV line

### Evidence (source-verified)

- `NavBreakdown` (`src/farmbench/engine/scoring.ts:63-109`) has cash, inventory, machinery, structures, livestock, apiary, growingCrops, perennialStands, land, receivables, prepaidExpenses, coopEquity and several optional enterprise buckets — but no flower bucket. A grep for `flower` in `scoring.ts` returns no matches.
- `NAV_BUCKET_BASES` (`:122-155`) and `NAV_BUCKET_PRODUCERS` (`:193-244`) likewise have no flower entry. `computeNav` sums flower bunch lots into the shared `inventory` bucket and flower stands into `growingCrops` (via `growingCropValueCents`, which multiplies repeat-cut flowers by remaining cuts).
- `computeDetailedNav` / `DetailedNavBreakdown` (`scoring.ts:1885-1930`) expose zone/lot/head lines but no flower line; `detailedNavSync` (`engine/state/nav.ts:84`) therefore publishes no flower line through `get_observation`.
- `assertHistoryAndGradedLots` / `assertStateInvariants` have no flower NAV seam; `flowerEnterpriseBudget` margin (`flower-enterprise.ts`) is an observation, not a scored bucket.

**Impact (Medium).** Hidden state / partial mechanic: flower value is not lost (it rides `inventory` + `growingCrops`), but the enterprise's assets, cooler capital, cut-labour liability and cull loss are not separately visible in terminal NAV, impairing scoring attribution and observability. This is the prompt-listed still-open item, confirmed at its current owner (`scoring.ts#NavBreakdown`, `#computeNav`, `#computeDetailedNav`; `state/nav.ts#detailedNavSync`). It is not a re-report of a resolved item.

### Exact fix

1. Add `flowers?: number` to `NavBreakdown` (`scoring.ts:63`) with basis `'basis'` in `NAV_BUCKET_BASES` (`:122`) and a producer in `NAV_BUCKET_PRODUCERS` (`:193`) naming the seam: bunch lots in `state.inventory` + `field.cropStand.flowerCutting` remaining-cut value + derived cooler/cut-labour lines.
2. Populate it in `computeNav`/`assembleNav` (`:771-960`) from flower bunch lot values and remaining-cut growing value; keep `total` unchanged by treating the bucket as a slice of `inventory` + `growingCrops` (no new asset, no double count). Keep the 0.85 growing haircut authority in scoring.
3. Add a `flowerNavCents` line to `DetailedNavBreakdown` (`scoring.ts:1885`) populated in `computeDetailedNav` (`:1922`) and surface it through `detailedNavSync` (`state/nav.ts:84`) and `get_observation`.
4. Add an invariant seam in `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` asserting `flowers === Σ flower lot value + Σ remaining-cut stand value` and `flowers ≤ inventory + growingCrops`.

### Regression scenarios

- **Positive:** on a farm with two flower bunch lots and one partially-cut stand, `detailedNavSync(state).flowerNavCents` equals the sum of flower lot values plus remaining-cut growing value; `total` still reconciles to `computeNav(state).total`; `get_observation` publishes the flower NAV line with basis `basis`.
- **Negative:** a no-flower farm reports `flowerNavCents = 0` (or omitted) and its terminal NAV/profit is bit-identical to today's; a forced-liquidation basis still applies the existing inventory/growing haircuts to flower value (no double count).

---

## Resolved since prior audit (source-verified; NOT re-reported as open)

| Prior id | Resolution confirmed at current symbol | Evidence |
| --- | --- | --- |
| MX-04 | Named flower variety rows exist in `catalog/data/varieties/varieties.json` and reach the agent via `rankVarietiesCanonical` in `get_variety_ranking`. | `engine/varieties.ts#rankVarietiesCanonical:279`; `tools/registry/observe.ts:1632` |
| MX-05 | `FL-${order.id}` flower lot ids are disjoint from oilseed `L-` ids. | `engine/crop-completion.ts:1592` |
| MX-06 | `flower_cull` (cull, bunch) and `oil_crush` (`sunflower`, `lb`) are disjoint; `sell_direct` rejects a flower lot in a non-flower channel and wrong-unit lots. | `catalog/data/markets/markets.json`; `market-channels.ts:541-555, 628-666` |
| AUD-03 | `buyerStandingBlock` gates `sell_direct` before price/capacity; standing is one authority. | `engine/buyer-standing.ts#buyerStandingBlock:222`; `market-channels.ts:490-501` |

**AUD-02 nuance.** The prompt lists AUD-02 as still open with the premise that the ornamental flower block lacks a calibrated heat rule. Current source disproves that premise (`FLOWERING_HEAT_RULES` flower keys at `timing-curves.ts:657,666`; `floweringHeatGroup` at `crop-zones.ts:1776-1777`). The genuinely open residue — the grade branch has no live caller — is filed above as **MX-AUD-02** at its current owner (`crop-quality.ts#harvestQualityOverlay`) rather than as the original finding.
