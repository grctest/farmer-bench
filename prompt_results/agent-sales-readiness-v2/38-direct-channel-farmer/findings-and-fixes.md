# Findings and fixes - 38 direct-channel farmer

Verdict: **partial**. The crop direct-sale loop is real (engine price, cash
settlement, labour debit, standing write), but capacity is enforced per
crop/unit bucket instead of per channel, livestock direct sales ignore standing,
and the standing downside is unreachable or permanent. Severities: **3 high, 5
medium, 4 low**. Source-only audit: runtime not re-probed.

## High

### H1 - Daily capacity is bypassable across crops/units
- Evidence: `src/farmbench/tools/registry/market-channels.ts:935-957` checks
  `directCapacityRemaining(capacity, soldToday)` where
  `soldToday = directSales[directSalesCounterKey(channelId, crop, saleUnit)]`.
  `daily_capacity_units` is channel-wide (`src/farmbench/catalog/data/markets/markets.json:92`).
- Effect: 600 bu corn + 600 bu wheat both pass a 600-unit `direct_csa` cap; the
  read then clamps the overrun to zero (`src/farmbench/tools/registry/quotes.ts:362`).
- Fix: enforce on the channel-wide sum of counters (normalized to the capacity
  unit) in `market-channels.ts:935-957`, or make the capacity explicitly
  per-unit in the catalog schema and readout.

### H2 - Livestock direct sales pay a flat premium, not the standing-scaled one
- Evidence: `market-channels.ts:1029-1033` uses
  `channelPremiumPct(channel.price_premium_pct)` directly;
  `directPremiumPct`/`directSalePriceCents`
  (`src/farmbench/engine/direct-channels.ts:92-112`) are only called on the crop
  branch (`market-channels.ts:1189-1193`). The tool description promises a
  standing-scaled premium (`market-channels.ts:469-470`).
- Fix: apply `directSalePriceCents`/`directPremiumPct` in the livestock branch.

### H3 - Direct standing can only rise; a miss, once recorded, is permanent
- Evidence: `directDeliveryOutcome` (`direct-channels.ts:167-196`) returns
  `fulfilled:false` only for `deliveredQuantity <= 0`, but its only caller
  passes the validated positive sale quantity (`market-channels.ts:584-590`,
  `937-941`) - the -8 branch is dead. `sell_direct` creates no delivery
  booking, so a miss is reachable only via `schedule_delivery` to a direct
  channel id (`src/farmbench/tools/registry/logistics.ts:1306-1404`) plus
  `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:1008`,
  `1040-1090`); the `delivery_miss:` marker is never cleared
  (`src/farmbench/engine/buyer-standing.ts:124-129`).
- Fix: create a real direct delivery obligation and pass
  `sale.paidQuantity`; add a marker clear/expiry path.

## Medium

### M1 - Channel read publishes the headline premium, not the effective one
- Evidence: `quotes.ts:352` sets `effectivePremiumPct` to
  `channel.price_premium_pct ?? 0`; no standing or labour is published, though
  the sale uses `getBuyerStanding` (`market-channels.ts:958-959`) and
  `directLabourCostCents` (`market-channels.ts:1245`).
- Fix: publish `standing`, `directPremiumPct(headline, standing)`,
  `labourCostCents` and a net figure in `getMarketChannels`.

### M2 - Certification gate ignores crop coverage and names no enabling tool
- Evidence: gate checks only the id (`market-channels.ts:557-578`), while
  `resolveCertificationSale` filters by `certificationCoversCrop`
  (`src/farmbench/engine/certifications.ts:1005-1017`, `195-200`). `local_csa`
  does not cover winter_wheat/oats/barley (`certifications.json:98-107`) that
  `food_hub` accepts (`markets.json:154-166`). Refusal data lacks
  `enablingTool` (`market-channels.ts:570-575`).
- Fix: add crop coverage to the gate and `enablingTool: 'apply_certification'`.

### M3 - Channel delivery slots are not enforced
- Evidence: `sell_direct` is phase `M/A/E` only (`market-channels.ts:468`);
  `channel.delivery_slots` (`markets.json:68,90,105,122,138,167`) is never read,
  unlike `schedule_delivery` (`logistics.ts:1319-1329`).
- Fix: compare `phaseDeliverySlot(clock.phase)` with the channel slots and
  return `OUT_OF_HOURS`.

### M4 - Labour is charged on requested quantity, not paid quantity
- Evidence: `directLabourCostCents(labourMinutes, quantity)`
  (`market-channels.ts:1245`) runs before `sellSpotLot`, whose
  `sale.paidQuantity` may be lower (`src/farmbench/engine/markets.ts:940-1000`).
- Fix: reconcile labour against `sale.paidQuantity` after settlement.

### M5 - No settlement receipt or reconciliation
- Evidence: the success payload (`market-channels.ts:1339-1374`) has no ledger
  ids and no gross-minus-labour reconciliation; premium, sale and labour are
  separate `postLedgerEntry` calls (`market-channels.ts:1036-1088`,
  `1279-1305`).
- Fix: return ledger ids and a reconciliation block; post the legs atomically.

## Low

### L1 - `buyer_contact_id` is ignored by `sell_direct`
- Evidence: `florist_direct`/`flower_cull`/`oil_crush` declare
  `elevator-staff` (`markets.json:111,127,144`), but standing is keyed by the
  channel id (`src/farmbench/engine/buyer-standing.ts:33-37`).
- Fix: use the contact as the standing key or drop the field.

### L2 - `sell_direct` admits `contract` channels with no sale outlet
- Evidence: `market-channels.ts:525-537` accepts `channel_type: 'contract'`;
  `cover_mix_service` (`markets.json:178-188`) has no settlement outlet and is
  refused later as unsellable (`market-sale-paths.ts:600-614`).
- Fix: restrict to `direct` or return an explicit `NO_SALE_OUTLET`.

### L3 - `direct_local` has no premium, cap or labour
- Evidence: `markets.json:64-74` declares none of the three fields, so the
  channel is uncapped, unpaid and free; `market-channels.ts:943-944` skips the
  capacity check when undefined.
- Fix: disclose the intent or add provisional values.

### L4 - The -8 unfulfilled standing branch is dead code
- Evidence: `direct-channels.ts:172-174` cannot be reached from its only
  caller (`market-channels.ts:937-941`); folded into H3 but recorded separately
  as dead code.
- Fix: remove it or wire a real unfulfilled outcome.
