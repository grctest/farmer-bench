# Findings and fixes

Severity-ranked for an AI agent whose edge is cull-to-cash transmission.
Every finding cites a file/symbol chain or a fixed-seed (`--seed 1`) dispatcher probe result.

Probe records used below:

- **P1** `/tmp/opencode/probe-cull.ts` - seed 1, opening `H-001` layer herd, plus spent-hen and dairy-cull state patches; calls `manage_livestock sell`, `cull_livestock`, `get_cull_quote`, `get_observation`.
- **P2** `/tmp/opencode/probe-cull2.ts` - seed 1, buys 6 dairy cows, then sell/cull/certificate; NAV before/after one sale; minimum-batch refusals.
- **P3** `/tmp/opencode/probe-cull3.ts` - seed 1, `productUnits: 100`, sells all head, then `collect eggs`.
- **Tick timing** `/tmp/opencode/probe-tick-time.ts` - one `end_phase` = 10,683 ms.
- **ART** `docs/reference/scripted-year-baseline.json` - committed fixed-seed 365-day reference runs, 120 lens counterfactuals and 12 mechanic scenarios.

## Verified working (not findings)

- Caller price marks are discarded and echoed: P1 sell with `priceCentsPerHead: 9_999_999` returned the same 124 cents and `ignoredArgs: ['priceCentsPerHead']`; `cull_livestock` echoed `priceCentsPerHead`, `transportCondition`, `transportHours`.
- The sale gate blocks before cash: P2 sell/cull/certificate after purchase -> `STANDSTILL_BLOCK`, `daysRemaining: 6`.
- The cull curve is authoritative at the `sellLivestock` settlement: dairy patch -> 57,437 = `111,840 x 0.51 x 1.007`.
- Cash and herd book value settle through one balanced posting: P1/P2 cash +118/+116 and NAV -682/-684; ART records the cull payout as 116 cents on `cash` with `ledgerBalanced: true`.

---

## F1 - Four cull price authorities for one animal (High)

**What is wrong.** The same animal is quoted at four different prices depending on which public surface the agent reads: `get_cull_quote`, the observation `sales.culls` slice, `manage_livestock action:sell`, and `cull_livestock`.

**Evidence (source-verified + P1).**
- `src/farmbench/tools/registry/quotes.ts#getCullQuote` (437-479): `defaultCullPriceCentsPerHead` + `cullPriceCurve` from caller args; never reads the herd's weight, condition or class; `enablingTool: 'cull_livestock'`.
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (1554-1587): `defaultCullPriceCentsPerHead` + `cullPriceCurve` only; no catalog floor, procedure or welfare multiplier; `enablingTool: 'manage_livestock action:sell'`.
- `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (2753-2801): listed price -> `cullQuoteForHerd` -> curve -> spent-hen catalog floor -> procedure -> welfare -> transport.
- `src/farmbench/tools/registry/animal-care.ts` `cull_livestock` (1068-1086): `defaultCullPriceCentsPerHead` only, fixed transport.
- P1 spent-hen herd: observation **25**, `get_cull_quote` **120**, sell **152**, cull_livestock **105** (payout 102). P1 dairy-cull herd: sell **57,437** vs cull_livestock **111,840** vs `get_cull_quote` **111,840**.

**Fix.** Add one engine helper, e.g. `src/farmbench/engine/livestock-cull-price.ts#cullQuoteCentsPerHead(state, herd, head, {animalIds, transport})`, composing catalog base -> class curve -> procedure -> welfare -> transport. Call it from `registry-livestock.ts#sellLivestock`, `animal-care.ts` `cull_livestock`, `quotes.ts#getCullQuote`, `observe-views.ts#buildSalesObservationSlices` and `livestock-processing.ts#calfPreSaleQuote`. Add a parity test asserting all surfaces return the same cents for the same herd.

## F2 - Dairy class discount stacks on an already-cull-priced base (High)

**What is wrong.** `cullPriceCurve` applies `dairy_cow: 0.6` (plus up to 50% lateness) to a base that is already the cull-cow value, while the other public cull outlet pays the undiscounted base.

**Evidence.** `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` (1469-1479) `baseCurve.dairy_cow = 0.6`; `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_PRICE_CENTS_PER_KG.dairy_cow = 233`, which mirrors `cull-cow` 140,000 cents/head over 600 kg (`src/farmbench/catalog/data/products/livestock.json`). P1 dairy patch: sell multiplier `0.51` = `0.6 x (1 - 3 x 0.05)`, price 57,437; `cull_livestock` price 111,840.

**Fix.** Pick one policy in `cullPriceCurve`: either delete `dairy_cow` from the discount table (a dairy cull is already prime-cull value), or keep it and make `cull_livestock` consume the same curve (F1). Bind `DEFAULT_CULL_PRICE_CENTS_PER_KG` to the catalog product rows rather than a copied literal.

## F3 - Transport welfare is caller-minted on one outlet and decorative on the other (High)

**What is wrong.** On `manage_livestock sell`, `transportCondition`/`transportHours` are free caller choices that multiply the payout; on `cull_livestock` they are accepted by the schema and ignored, fixed at `standard/4h`, so a welfare violation can never fire there. No transport record is persisted and no welfare floor gates the live cull.

**Evidence (P1 + source).** `registry-livestock.ts#sellLivestock` (2876-2923) reads the caller args; matrix: careful/0h net 124, standard/4h 118, poor/4h 100 (+1 mortality head), standard/24h 96 (`violation: true`). `animal-care.ts` (1041-1052) ignores them -> `ignoredArgs` and fixed score 75. `livestock-processing.ts#processorTransportSettlement` (1120-1153) does enforce `DELIVERY_WELFARE_FLOOR` and can payout 0. `livestock-welfare.ts#transportWelfare` (328) has no cost term for the condition.

**Fix.** Derive hours from persisted logistics and persist `{condition, hours, transportScore, shrinkPct, mortalityHead}` on the sale movement (`livestock-movements.ts#appendHerdMovement`). Price "careful" (labour/time) and apply the published welfare floor in `sellLivestock` and the auction path, as the processor path does. In `cull_livestock`, either honour the args or remove them from the advertised schema (`input-schema-fallbacks.json`).

## F4 - Whole-herd sale leaves a zero-head herd that keeps collectable product (Medium)

**What is wrong.** `sellLivestock` never removes a herd when its head reaches zero, and `removeHeadAndValue` does not scale `productUnits`. The empty herd stays in state/observation and can still `collect`.

**Evidence (P3 + source).** `registry-livestock.ts#sellLivestock` (2930-2985) assigns `livestock[index]` unconditionally; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (242-266) never touches `productUnits`; `registry-livestock.ts#resolveProductUnitDraw` (455-482) has no head guard. P3: sell all 60 head -> `headAfter: 0`, `productUnitsAfter: 100`, `collect eggs` -> `OK`, lot 100 eggs / 2,667 cents. Contrast `animal-care.ts#removeHead` (250-255) and `registry-livestock-sales.ts` (1466), which drop zero-head herds.

**Fix.** In `sellLivestock`, filter out `head === 0` herds and proportionally reduce `productUnits`/`productUnitsByProductId`; add a `head > 0` guard in `resolveProductUnitDraw` and an invariant rejecting `head === 0 && productUnits > 0`.

## F5 - `cull_livestock` does not move buyer standing (Medium)

**What is wrong.** The sell outlet records a counterparty sale; the economic-cull outlet posts cash only.

**Evidence.** `registry-livestock.ts#sellLivestock` (2986) calls `src/farmbench/engine/reputation.ts#recordSaleReputation`; `animal-care.ts#recordSale` (264-311) has no reputation call, and the `cull_livestock` handler never reaches one.

**Fix.** Route `cull_livestock` settlement through the same helper as `sellLivestock` (F1), so both move `livestock_buyer` standing once per settled sale.

## F6 - `get_cull_quote` ignores persisted herd state and accepts caller overrides (Medium)

**What is wrong.** With a `herdId` it uses only `speciesId`; weight/condition come from defaults and `cullClass`/`monthsLate` from the caller. It names `cull_livestock`, whose settlement ignores the curve.

**Evidence (P1).** Spent-hen herd -> `get_cull_quote {cullClass:'prime', multiplier:1, priceCentsPerHead:120}` while `cullClassForHerd` said `spent_hen` and `cull_livestock` paid 105. Source: `quotes.ts#getCullQuote` (437-468).

**Fix.** Resolve the herd through `cullClassForHerd`, its persisted weight/condition and the shared price helper; reject caller `cullClass`/`monthsLate`/`avgWeightKg` when a herd is named (echo in `ignoredArgs`); point `enablingTool` at the outlet whose settlement matches.

## F7 - Cull-only enterprise is structurally loss-making (Medium)

**What is wrong.** Buying stock at catalog price and culling it always realizes a large loss, and book value does not depreciate, so a cull-focused season cannot be profitable from cull value alone.

**Evidence.** `src/farmbench/catalog/data/animals/animals.json` dairy_cow `purchase_price_cents_per_head: 200000`; best live cull 111,840 (`livestock-breeding.ts`), sell-curve cull 57,437 (P1); `src/farmbench/engine/livestock.ts#settleHerdBookValue` (374) writes down only on mortality; ART: all three 365-day reference attempts unprofitable (-23,045,970 / -27,508,202 / -16,597,981) and the cull mechanic scenario is `profitCents: -683` with `targetValueFlowCents: 116`.

**Fix.** Calibrate the live cull base against the catalog `cull-cow` price and either apply class/age-aware purchase pricing or an explicit depreciation schedule; publish a `cull-margin-band` calibration observation. If the design intent is that culling is an end-of-life cost, say so in the profit-lever text instead of advertising `sell_cull` as a lever.

## F8 - The persona lens for this prompt does not price the cull seam (Medium)

**What is wrong.** The committed counterfactual for `45-cull-cow-sale-farmer` is a generic herd book-value patch, identical to lenses 43, 46 and 47.

**Evidence.** `src/farmbench/runner/lifecycle-drivers-environmental.ts#herdLens` (561) + `HEALTHY`/`WEAK` (762-771) + the spec at 1419-1422. ART rows for 43/45/46/47 share `carefulHash 18f863e3...`, `controlHash bd79861...` and `deltaCents 418333`.

**Fix.** Give lens 45 a cull-specific transform and settlement steps: a herd with a cull class, one arm selling through `manage_livestock sell`/`cull_livestock`, one arm blocked by standstill, asserting a positive cash delta and a published NAV delta. A lens that is byte-identical to three other personas is not evidence for this one.

## F9 - Observation cull slice is incomplete and can disappear (Low)

**What is wrong.** Only non-prime herds appear, at most 4 rows, prunable under the 900-char budget, and the quote omits settlement multipliers.

**Evidence.** `observe-views.ts#buildSalesObservationSlices` (1554-1587); `observe-views-slices.ts#SALES_SLICE_LIMIT` (4), `SALES_SLICE_CHAR_BUDGET` (900), `SALES_SLICE_PRUNE_ORDER` (culls 15th); P2 opening `salesKeys: []`; P1 spent hen `readQuoteCentsPerHead: 25` vs 152 settled.

**Fix.** Publish a per-herd quote from the F1 helper with an `ObservationBasis`, include prime herds, move `culls` ahead of `auctions`/`customHire` in the prune order (or exempt it), and keep the `enablingTool` aligned with the settling outlet.

## F10 - Gross price reported, net cash posted (Low)

**What is wrong.** `priceCentsPerHead` excludes the transport/welfare adjustment that `netRevenueCents` applies.

**Evidence (P1).** standard/4h: `priceCentsPerHead 124` vs `netRevenueCents 118`. Source `registry-livestock.ts#sellLivestock` (3006, 3016).

**Fix.** Return `grossCentsPerHead`, `transportMultiplier`, `welfareMultiplier` and `netCentsPerHead` separately.

## F11 - Movement certificate is a transfer row, never consumed (Low)

**What is wrong.** Issuing the certificate appends a `transfer` movement of `head` without removing animals, and one certificate then satisfies all later sales.

**Evidence.** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (385-400) appends the row; `certificateForHerd` (439-478) returns the newest certificate on any later sale; `registry-livestock-followups.ts#movementFollowup` (250-275) applies it; the sale movement (`registry-livestock.ts`, 2936-2949) carries no `certificateId`. P2: certificate blocked during standstill, and the purchase movement has no certificate.

**Fix.** Model the certificate as a permit record (or a `movement` with `kind: 'permit'`) rather than a transfer, bind it to the sale head, and attach/consume it on the sale movement; issue a purchase certificate in `buyLivestock`.

## F12 - Culled animals are written as `offspring` genetics rows (Low)

**What is wrong.** `cull_livestock` appends one genetics record per head with `role: 'offspring'` and `status: 'culled'`.

**Evidence.** `animal-care.ts` (1099-1110). The genetics ledger is capped at 400 records (`livestock-cohorts.ts#GENETICS_LEDGER_CAP`).

**Fix.** Use a cull-specific role (or copy the removed animal's real role) and skip the record when the animal is not tracked.

## F13 - Weaned-head premium is not settled on a live sale (Low)

**What is wrong.** The gate result carries `weanedHeadPremiumCents` and NAV prices it, but the sale posting ignores it, so the premium leaves NAV without cash.

**Evidence.** `src/farmbench/engine/livestock-sale-gate.ts` (487-493); `src/farmbench/engine/livestock-value.ts#weanedHerdNavCents` (278); `registry-livestock.ts#sellLivestock` (2956-2963) passes only `valueRemovedCents` and `writeOffCents`.

**Fix.** Include the sold weaned premium in proceeds or post it as an explicit write-off line, reusing `weanedPremiumCentsFromLot` semantics.

## F14 - Livestock auction quote uses fixed draws, not the live ladder (Low)

**What is wrong.** `get_auction_quote` builds livestock bids from `[0.25, 0.5, 0.75]` and a species base, while the live auction draws seeded uniforms and grades the herd.

**Evidence.** `src/farmbench/tools/registry/quotes.ts#getAuctionQuote` (588-608); live path `registry-livestock-depth.ts` (371-385, `uniform(seed,'livestock',...)`) and `livestock-processing.ts#auctionSale`.

**Fix.** Call `auctionBidsForState`/`auctionSale` with the session seed and persisted herd state, or label the fixed-draw ladder explicitly as a static illustration.

---

## Suggested order of work

1. F1 + F2 (one price authority) - without this the agent cannot plan a cull.
2. F3 (transport truth) - the second caller-controlled economic input.
3. F4 (empty-herd leak) - a state-integrity bug with an exploit surface.
4. F5/F6/F9/F10 - consistency of reads and evidence.
5. F7/F8 - calibration and persona evidence.
6. F11-F14 - paper-trail and quote hygiene.
