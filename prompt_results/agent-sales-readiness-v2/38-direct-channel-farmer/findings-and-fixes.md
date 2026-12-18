# Findings and fixes - direct channel

Verdict **READY-WITH-GAPS**. The crop direct-sale loop is live and settles real money, but the
daily channel cap leaks across crops, packing labour is unit-blind, the animal-product branch
ignores standing, and several agent-facing hints are wrong. Findings are ordered by severity.

Evidence labels: **source-verified** (file/symbol + live-caller chain), **runtime-probed**
(`_probe-seed1-dispatcher.ts`, seed 1, real dispatcher), **helper-probed**, **play-probe**
(`bun src/farmbench/cli.ts play --seed 1 --script _probe-seed1.txt`).

---

## F1 [High] Daily channel capacity is enforced per crop bucket, not per channel

- **Where:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`, lines 933-960
  (`key = directSalesCounterKey(channelId, crop, saleUnit)`, `soldToday = directSales[key]`,
  capacity check), with `src/farmbench/engine/direct-channels.ts#directSalesCounterKey`.
- **Why:** each crop (and unit) gets its own counter, so every crop receives the full
  `daily_capacity_units`.
- **Live chain / probe:** runtime-probed seed 1 - 500 bu corn + 500 bu soybean settled OK on the
  600-unit `direct_csa` channel; `get_market_channels` then reported `remainingCapacity: 0`, and
  a further 100 bu corn still settled OK (1,100 units that day). A fresh run's 601 bu corn was
  correctly refused `CAPACITY_EXCEEDED`.
- **Fix:** sum all `directSales` keys with the `${channelId}:` prefix (one shared helper used by
  both `sell_direct` and `getMarketChannels`), or key the counter by channel + day only.
- **Evidence:** runtime-probed.

## F2 [High] Packing labour is charged per declared unit with no unit normalization

- **Where:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`, lines 1245-1246
  (`directLabourCostCents(channel.labour_minutes_per_unit, quantity)`);
  `src/farmbench/engine/direct-channels.ts#directLabourCostCents`;
  `src/farmbench/catalog/data/markets/markets.json` `direct_csa` (1.5 min/unit,
  `unit_by_crop: {sunflower: lb}`, lines 75-99).
- **Why:** 1.5 minutes is charged per *unit*, and for sunflower/pumpkin the unit is a pound:
  45 c/lb of labour against a 2.75 c/lb premium at standing 50 (5.5 c/lb at 100).
- **Helper probe:** net premium/unit at standing 50/100 - sunflower (lb) -42/-39, pumpkin (lb)
  -45/-44, corn (bu) +6/+56, soybean (bu) +82/+208.
- **Fix:** normalize to a bushel-equivalent or a per-channel `capacity_unit`; recalibrate
  `direct_csa` and `oil_crush` labour rates on one published basis; return a
  `NEGATIVE_NET` warning when labour exceeds the premium.
- **Evidence:** helper-probed + source-verified.

## F3 [Medium] Livestock-product direct premium ignores standing

- **Where:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`, lines 1032-1035
  (`channelRevenue = round(baseRevenue * (1 + premiumPct/100))`); contrast the crop branch at
  1192-1196 which calls `directSalePriceCents`.
- **Why:** the standing-scaled helper is bypassed, so a standing-50 buyer gets the full headline
  premium. Standing is still updated (lines 1092-1120), so the write has no pricing effect.
- **Fix:** price the adjustment through `directPremiumPct(premiumPct, standing)`, echo
  `standing`/`premiumPct`.
- **Evidence:** source-verified.

## F4 [Medium] Certification refusal names no enabling tool; readout misdirects

- **Where:** `market-channels.ts#sell_direct`, lines 570-578 (`CERTIFICATION_REQUIRED` with only
  `{channel, required}`); `src/farmbench/tools/registry/quotes.ts#getMarketChannels`, lines
  354-356 (`enablingTool: 'sell_direct'` even when `gateSatisfied: false`).
- **Why:** the agent is told to use the tool that just failed; the clearing tool is
  `apply_certification` (`src/farmbench/tools/registry/certification.ts:83`).
- **Probe / record:** play-probe seed 1 returned `{"channel":"food_hub","required":"local_csa"}`
  with no hint; `scripts/enabling-tools-baseline.json` line 256 records the accepted debt.
- **Fix:** add `enablingTool: 'apply_certification'` and make the readout's tool gate-aware.
- **Evidence:** play-probe + source-verified.

## F5 [Medium] Certification channel gate ignores crop coverage

- **Where:** `market-channels.ts#sell_direct`, lines 558-579 (checks only the definition id);
  `src/farmbench/engine/certifications.ts#certificationPremiumPct`, lines 300-315 and
  1074-1082 (filters by `certificationCoversCrop`).
- **Why:** `local_csa` does not cover oats/barley, but the `food_hub` gate opens for them and the
  certification premium silently resolves to zero.
- **Probe:** play-probe seed 1 - with `local_csa` certified, `sell_direct food_hub oats` reached
  inventory (`INSUFFICIENT_INVENTORY`), not `CERTIFICATION_REQUIRED`.
- **Fix:** apply `certificationCoversCrop` in the gate, or reject a channel/cert pair with
  disjoint scopes at catalog load.
- **Evidence:** play-probe + source-verified.

## F6 [Medium] Negative channel premium is clamped to zero

- **Where:** `src/farmbench/engine/direct-channels.ts#channelPremiumPct` -> `clampPct`
  (lines 77-83, 208-210); `markets.json` `flower_cull` `price_premium_pct: -60` (lines 117-132).
- **Why:** the cull buyer is advertised at -60% (`get_market_channels` shows -60) but settles at
  0%, i.e. full base price.
- **Helper probe:** `channelPremiumPct(-60)` returns `0`.
- **Fix:** allow -100..200 in `clampPct` (and handle a non-positive price with a typed refusal),
  or reject negative premiums at catalog load so read and write cannot disagree.
- **Evidence:** helper-probed + source-verified.

## F7 [Medium] Phantom enabling tool `sign_forward_contract`

- **Where:** `src/farmbench/engine/market-sale-paths.ts#noContractRefusal`, lines 108-116;
  `src/farmbench/tools/registry/observability.ts`, lines 852 and 1977.
- **Why:** the registered tool is `sign_marketing_contract`
  (`src/farmbench/tools/registry/markets.ts:437`); `noticeEnablingTool` normalizes notices only,
  not tool result data.
- **Probe:** play-probe seed 1 - `get_crop_guide {cropId:"winter_wheat"}` and `{cropId:"oats"}`
  returned `"enablingTool":"sign_forward_contract"`. The same phantom name is in the
  `NO_CONTRACT` refusal, which `sell_direct` returns without even carrying the hint (lines
  1223-1239), so a direct sale of contract-strict potato/pumpkin dead-ends.
- **Fix:** rename all three sites to `sign_marketing_contract`; extend enabling-tool integrity
  checks to tool result data.
- **Evidence:** play-probe + source-verified.

## F8 [Low] Caller-supplied `premiumPct` is silently ignored (not rejected, not echoed)

- **Where:** `market-channels.ts#sell_direct`, lines 924-932 (ignored set is
  `FINISHED_GOOD_PRICE_ARGS + IGNORED_SALE_PRICE_ARGS + grade/gradeId`);
  `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, lines 221-236 (has
  `premiumCents`, not `premiumPct`).
- **Why:** `premiumCents` is echoed in `ignoredArgs`; `premiumPct` is accepted by the permissive
  dispatch schema and dropped without a trace.
- **Probe:** runtime-probed seed 1 - `sell_direct {..., premiumPct: 50}` settled OK with no
  `ignoredArgs`; `validateToolArgs` returned `{ok: true, unsupportedArgs: []}` for the same args.
- **Fix:** add `premiumPct`/`premium_pct` to `IGNORED_SALE_PRICE_ARGS` (echoed) or to the
  rejection set; the persona's "tries a caller premium and expects rejection" should get an
  explicit answer.
- **Evidence:** runtime-probed.

## F9 [Low] No pre-sale direct quote; effective premium is never observable

- **Where:** `src/farmbench/tools/registry/quotes.ts#getMarketChannels`, line 346
  (`effectivePremiumPct: channel.price_premium_pct ?? 0`); the only direct tools are
  `sell_direct` and `get_market_channels` (`market-channels.ts:466`).
- **Why:** the applied premium is `headline x standing/100`, but the read publishes the
  headline, no standing, and there is no `get_direct_quote` analogous to
  `quotes.ts#getSpotQuote` (lines 105-144). After standing moved to 54 the probe still read 22.
- **Fix:** publish `standing` and `directPremiumPct(headline, standing)` on the row and add a
  read-only direct quote that runs the settlement chain.
- **Evidence:** runtime-probed + source-verified.

## F10 [Low] Delivery slots are not enforced on direct sales

- **Where:** `market-channels.ts#sell_direct` never reads `channel.delivery_slots`;
  `markets.json` `florist_direct` is morning-only (lines 100-116); `sign_marketing_contract`
  does enforce slots (`src/farmbench/tools/registry/markets.ts`, lines 477-503).
- **Why:** the same catalog field binds one outlet and not another.
- **Fix:** enforce slots in `sell_direct` (refusal naming the open slot) or remove the field from
  direct channels.
- **Evidence:** source-verified.

## F11 [Low] Delivery outcome is not tied to the sale; standing can only rise

- **Where:** `market-channels.ts`, lines 940-944 (`directDeliveryOutcome`);
  `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`, lines 162-191 and
  `directStandingDelta`, 142-148; `applyDeliveryWindowMisses`
  (`src/farmbench/engine/market-system.ts`, lines 1023-1117); marker clear at
  `src/farmbench/tools/registry/logistics.ts`, lines 2043-2045.
- **Why:** `sell_direct` creates no delivery booking, so the outcome is always on-time (+2); the
  -8 branch needs `deliveredQuantity <= 0`, impossible after the quantity guard; `applyDelivery
  WindowMisses` lowers standing but writes no `delivery_miss` marker, so the direct-sale read
  cannot see the miss, and only `settle_elevator` clears the marker.
- **Fix:** tie a delivery record to the sale, or remove the dead branches; write/clear the miss
  marker on the same channel lifecycle.
- **Evidence:** source-verified (+ probe standing 50->52->54->56).

## F12 [Low] Direct channels bypass crop scope and mix units for animal products / finished goods

- **Where:** `market-channels.ts`, lines 539-545 (any direct channel accepts any livestock
  product or `processed_*` good); lines 938-939 count them in a `channel:<crop>:bu` bucket.
- **Why:** eggs can be sold at `florist_direct` and a dozen eggs consumes one "bushel" of capacity.
- **Fix:** enforce product scope (or add explicit product-scope fields) and use each product's own unit.
- **Evidence:** source-verified.

## F13 [Low] Certification audit state can be rolled back; audit days are disclosed

- **Where:** `market-channels.ts`, lines 1179-1191 then 1223-1257 (`preAuditState`);
  `src/farmbench/engine/certifications.ts#auditCertificationsNight`, lines 748-849, and
  `certificationAuditFires`, 630-649; `get_certifications` `auditSchedule`.
- **Why:** a sale that fails after the audit discards the suspension/fine; the exact seeded audit
  days are published while the Night audit runs once per application per year.
- **Fix:** commit audit state independently of the sale; publish a probability/window instead of
  exact days.
- **Evidence:** source-verified + play-probe (`auditSchedule.days` shown on day 1).

---

## Verified working

- **source-verified + runtime-probed** All direct-channel helpers have live callers on the sale
  path: `directPremiumPct` through `directSalePriceCents` (`market-channels.ts:1192`),
  `directCapacityRemaining` (`:948` and `logistics.ts:420`), `directLabourCostCents`
  (`:981`, `:1246`), `directStandingDelta` (`:1094`, `:1309`),
  `directDeliveryOutcome` (`:940`), `channelSaleUnit`/`directSalesCounterKey` (`:597`, `:938`
  and `quotes.ts:312-317`). The suspected dead seam is **not** dead on the crop path.
- **runtime-probed** The crop premium is standing-scaled and settles: 511 c/bu at standing 50
  (460 x 1.11), 515 at 54.
- **runtime-probed** Labour is a balanced cash cost: 22,500 c for 500 bu, cash delta exactly
  revenue minus labour.
- **runtime-probed** Standing persists and feeds the next premium: 50 -> 52 -> 54 -> 56.
- **runtime-probed** A single-crop over-capacity attempt is refused (`CAPACITY_EXCEEDED`,
  remaining 600).
- **play-probe** All nine catalog channels load; `food_hub` blocks without `local_csa` and
  unblocks after `apply_certification`; `sell_direct` is advertised and routed.
