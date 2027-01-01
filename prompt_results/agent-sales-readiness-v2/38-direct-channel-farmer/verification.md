# Verification

Re-derived 2026-12-29 against the current `src/` and `lat.md/` tree with fixed-seed
(`--seed 1`) dispatcher probes.

## Evidence classes used

- `source-verified` — file/symbol read on the current tree with its live-caller chain.
- `runtime-probed` — output of a seed-1 dispatcher probe under `probes/`.

## Source symbol anchors and live callers

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `direct-channels.ts#directSalePriceCents` | yes | yes | yes | `market-channels.ts:1293` (`sell_direct`) |
| `direct-channels.ts#directPremiumPct` | yes | yes | yes | `directSalePriceCents`; `quotes.ts:359` |
| `direct-channels.ts#directCapacityRemaining` | yes | yes | yes | `market-channels.ts:1036,1046,1243,1498` |
| `direct-channels.ts#directLabourCostCents` | yes | yes | yes | `market-channels.ts:1076,1360` |
| `direct-channels.ts#directStandingDelta` | yes | yes | yes | `market-channels.ts:1192,1423` |
| `direct-channels.ts#directDeliveryOutcome` | yes | yes | yes | `market-channels.ts:1013` |
| `direct-channels.ts#directSalesCounterKey` | yes | yes | yes | `market-channels.ts:1001`; `quotes.ts:322` |
| `direct-channels.ts#channelSaleUnit` | yes | yes | yes | `quotes.ts:321`; `market-channels.ts:630`; `market-sale-redirect.ts:50` |
| `market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | `registry.ts:173` |
| `observe.ts#buildObservation` | yes | yes | yes | `tools/registry/observe.ts` |
| `markets.json` channel records | yes | yes | – | `catalog/markets.ts#loadMarketCatalog` |
| `tools/input-schema-fallbacks.ts` sell args | yes | yes | yes | dispatcher validation |

Zero-caller anchors: 0. Missing anchors: 0.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md#Direct channels` | yes |
| `lat.md/compliance-trade.md#Certifications` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/README.md` (root) | yes |

## Seed-1 dispatcher probes

| Probe file | Arms | What it proves |
|---|---|---|
| `probes/probe-direct-channels.seed1.ts` | orientation, premium, labour, capacity, caller price, certification gate, standing | live `get_market_channels`, `get_observation`, `sell_direct`, `apply_certification`, `schedule_delivery` |
| `probes/probe-direct-channels-2.seed1.ts` | caller price only, booked-delivery standing, capacity reset, insufficient cash | standing 50→52 and 511→513, crop-filter bug |
| `probes/probe-direct-channels-3.seed1.ts` | capacity advice, `end_day` vs `advance_one_day` | `CAPACITY_EXCEEDED.enablingTool` is unusable |
| `probes/probe-direct-channels-4.seed1.ts` | eggs through `direct_csa` | crop_ids gate bypass begins; source-verified standing bypass |
| `probes/probe-direct-channels-5.seed1.ts` | cross-crop capacity | 500 corn + 500 soybean refused; 100 soybean fills the cap |
| `probes/probe-direct-channel-season.seed1.ts` | day-265..365 season | production sale, daily cap, cash/NAV |

## Observed dispatcher results (seed 1, excerpts)

- `direct_csa` read: `headlinePremiumPct 22`, `effectivePremiumPct 11` @ standing 50,
  `capacity 600`, `remainingCapacity 600`, `gateSatisfied true`.
- `food_hub` read: `requires_certification "local_csa"`, `gateSatisfied false`.
- Sale 100 bu corn: `priceCentsPerUnit 511`, `basePriceCentsPerUnit 460`,
  `labourCents 4500`, `revenueCents 51100`, cash delta 46,600.
- `priceCentsPerUnit: 999999` → OK at 511 with `ignoredArgs ["priceCentsPerUnit"]`.
- `premiumPct: 75` → `VALIDATION_ERROR` (unsupported argument).
- After 100 bu sale, `get_market_channels {cropId:'corn'}` → `soldToday 0`,
  `remainingCapacity 600` (wrong); unfiltered → 100 / 500 (right).
- Fill to 600 then +1 → `CAPACITY_EXCEEDED`, `remaining 0`,
  `enablingTool "end_day"`; `end_day` → `NOT_IN_REFLECTION`.
- `food_hub` before cert → `CERTIFICATION_REQUIRED {channel, required}` (no tool).
- `apply_certification local_csa 40ac` → `CERT-0-90-1`, fee 32,000¢;
  `gateSatisfied true`; next sale pays `certificationPremiumPct 0`
  (`premiumWithheldReason` records incomplete).
- Standing after a plain sale: `standing 50`, `nextStanding 48`, but the blended
  `buyerStanding` stays 50 and the next price is 511 again.
- With a `schedule_delivery {dest:'direct_csa'}` booking: `nextStanding 52`,
  `buyerStanding 52`, next price 513.
- Cross-crop cap: 500 corn OK (remaining 100), 500 soybean
  `CAPACITY_EXCEEDED` (remaining 100), 100 soybean OK (remaining 0).
- Season: 3,185 bu corn sold over 6 days → gross 1,365,445¢, labour 143,325¢,
  net cash +1,222,120¢; NAV 30,526,417 → 30,289,790; receivables 0; standing
  50 → 59 (raw 48 → 55); the 601st unit of a day is `CAPACITY_EXCEEDED`.

## Environment

- Fixed seed: `1` (`createRun({ seed: '1', competitors: false, spatial: { ... gridEnabled: false } })`).
- No live model provider was invoked; every call went through
  `createSession` + `invokeTool` (`src/farmbench/runner/dispatcher.ts`).
- Preconditions (documented, not the lens): harvested corn lot injected in the
  fast arms; the standing crop in the season probe is fast-forwarded to mature at
  day 265 and dried to 12% after harvest.


---

# Post-implementation verification (2026-12-31)

Re-ran the fixed code with a new seed-1 dispatcher probe and targeted tests.
Original audit evidence above is left intact.

## New probe

`probes/probe-direct-channels-v2.seed1.ts` →
`probes/probe-direct-channels-v2.seed1.output.jsonl`
(`bun prompt_results/agent-sales-readiness-v2/38-direct-channel-farmer/probes/probe-direct-channels-v2.seed1.ts`).

| Label | Observed | Finding |
|---|---|---|
| `observation_direct_channels` | `sales.directChannels` present with `direct_csa` premium 22 / effective 11 / standing 50 / capacity 600 / labour 1.5; catalogue fields include `pricePremiumPct`, `dailyCapacityUnits`, `labourMinutesPerUnit`; `direct_local` 10 / 300 / 1 | 6, 12 |
| `sale_on_time_credit` | `standing 50 → nextStanding 52`, `deliveryStanding 52`, price 511 | 1, 8 |
| `crop_filtered_read_after_sale` | `soldToday 100`, `remainingCapacity 500`, `counterKey direct_csa:corn:bu:0:1` | 2 |
| `next_sale_uses_blended_standing` | `standing 52`, price 513 | 1, 8 |
| `caller_premium_ignored` | `code OK`, `ignoredArgs ["priceCentsPerUnit","premiumPct","premiumPercent"]` | 9 |
| `capacity_exceeded_enabling_tool` | `CAPACITY_EXCEEDED`, `enablingTool advance_one_day` | 3 |
| `contract_channel_refused` | `VALIDATION_ERROR` "channel is not a direct or food-hub sale channel" | 11 |
| `certification_required_enabling_tool` | `CERTIFICATION_REQUIRED`, `enablingTool apply_certification`, `requiredCertificationId local_csa` | 4 |
| `food_hub_gate_while_records_incomplete` | `gateSatisfied false`, `recordsComplete false`, `expectedRecords 1`, `premiumPayable false` | 5 |
| `food_hub_sale_after_cert` | `certificationPremiumPct 0`, records-incomplete reason | 5 |
| `livestock_direct_eggs` | `code OK`, effective premium 11 (standing-scaled from 22) | 7 |
| `livestock_unlisted_product_refused` | `VALIDATION_ERROR`, "channel does not accept this crop" | 7 |

## Regression tests added / updated

- Added `tests/unit/agent-sales-readiness-v2-direct-channel.test.ts` (8 tests
  covering findings 1–9, 11–12).
- Updated stale contracts in `tests/unit/engine/enh-bouquet-grade.test.ts`
  (direct_local now pays its published premium and labour),
  `tests/unit/sales-tails-coop.test.ts` (raw no-booking outcome is not on time;
  the sale helper is), and `tests/unit/engine/enh-slice-25.test.ts` (day-scoped
  counter key and record-complete certification gate).

## Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-direct-channel.test.ts` | 8 pass / 0 fail |
| `bun test tests/unit/engine/enh-bouquet-grade.test.ts tests/unit/sales-tails-coop.test.ts` | 7 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-25.test.ts -t "market-channel read model"` | 4 pass / 0 fail |
| `bun test tests/unit/entity-readiness/welfare-certified-implementation.test.ts` | 14 pass / 0 fail |
| `bun test tests/unit/processing-fixes-gates.test.ts -t "lien"` | 3 pass / 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts tests/unit/engine/v3-crossfile-impl2.test.ts` | 12 pass / 1 pre-existing `UNIT_MISMATCH` failure (unrelated lots unit fixture) |
| `bun test tests/unit/agent-sales-readiness-v2-buyer-ranking.test.ts tests/unit/engine/outlet-parity-direct.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/engine/physical-delivery-hauling.test.ts` | 4 pass / 2 pre-existing unrelated failures |
| `bun test tests/unit/engine/markets-lien-buyer-default.test.ts` | 13 pass / 2 pre-existing unrelated failures |
| `bun run catalog` | pass; catalogHash now `d0336644e9b52b93270243c5d8b42f39a50e1c4fa1d090918d09bb70ad154027` |
| scoped `bunx tsc --ignoreConfig … <touched files>` | pass |
| `bunx biome check --diagnostic-level=error <touched files>` | pass |
| `lat check` | pre-existing errors elsewhere; none in the edited `lat.md/marketing-channels.md` |

## Environment note

`bun run types` (whole-repo `tsc --noEmit`) did not finish inside the 4-minute
cap on this shared machine (SIGTERM). The touched-file scoped typecheck passed
instead. Golden hash regeneration was intentionally skipped; see the golden
impact note in `findings-and-fixes.md`.
