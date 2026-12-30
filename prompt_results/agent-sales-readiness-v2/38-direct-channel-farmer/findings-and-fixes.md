# Findings and fixes

Re-derived 2026-12-29 for `prompts/sales-prompts/38-direct-channel-farmer.md`.
Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed
`--seed 1` dispatcher probe.

| # | Severity | Finding | Evidence |
|---|---|---|---|
| 1 | **HIGH** | Every direct sale is scored as late because `sell_direct` creates no delivery booking, so the on-time +2 credit is unreachable and the premium only creeps up from sale reputation | probe + `direct-channels.ts#directDeliveryOutcome`, `buyer-standing.ts#getBuyerStanding` |
| 2 | **HIGH** | `get_market_channels {cropId}` reports `soldToday: 0` / full capacity after a sale (reader key lacks the writer's `:year:day` suffix) | probe + `quotes.ts:327` vs `market-channels.ts:1001` |
| 3 | MEDIUM | `CAPACITY_EXCEEDED` cites `end_day`, which fails with `NOT_IN_REFLECTION`; the real tool is `advance_one_day` | probe + `market-channels.ts:1052` |
| 4 | MEDIUM | `CERTIFICATION_REQUIRED` omits the enabling tool (`apply_certification`) | probe + `market-channels.ts:604` |
| 5 | MEDIUM | `get_market_channels` reports `gateSatisfied: true` while the sale withholds the certification premium for missing records | probe + `quotes.ts:341` |
| 6 | MEDIUM | `buildObservation` exposes no direct-channel premium/standing/capacity/gate; `catalogues.channels` has only id/name/type/cropIds; no `sell_direct` opportunity | probe + `observe.ts:6413` |
| 7 | MEDIUM | Livestock product direct sales use the raw headline premium, not standing-scaled; crop_ids gate bypassed for livestock | `market-channels.ts:1130-1135`, `:561` |
| 8 | MEDIUM | `nextStanding` in the response is the raw delivery component, not the blended score the next sale uses | probe + `market-channels.ts:1423` |
| 9 | LOW | Caller `premiumPct` is rejected as generic unsupported-argument `VALIDATION_ERROR`, not a price rejection | probe |
| 10 | LOW | Labour cost uses lot `quantity` not the channel-converted `channelQuantity` (latent cross-unit inconsistency) | `market-channels.ts:1360` vs `:1017` |
| 11 | LOW | `sell_direct` accepts `channel_type: 'contract'` (e.g. `cover_mix_service`) though the error says direct/food-hub | `market-channels.ts:549-558` |
| 12 | LOW | Catalog `direct_local` is a direct channel with no premium/capacity/labour | `markets.json` |

---

## 1. HIGH — Every direct sale is scored as late; the on-time +2 credit is unreachable

**File/symbol.** `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`
(line 167) returns `{ fulfilled: true, deliveredOnTime: false }` when no
`scheduled` delivery row has `productId === channelId`. `sell_direct`
(`src/farmbench/tools/registry/market-channels.ts:1419-1428`) uses that outcome
with `directStandingDelta(true, false) = -2`, while `recordBuyerSale`
(`engine/reputation.ts#recordSaleReputation`, line 252) adds +2 reputation.
`getBuyerStanding` (`engine/buyer-standing.ts:157-162`) averages reputation and
delivery standing.

**Observed (seed 1).** `sale_100bu` → `standing: 50, nextStanding: 48`; the
blended read `buyerStanding` is still 50 and the day-2 sale prices at 511 again
(`probe-direct-channels.seed1.ts`). Over six season sale days the raw delivery
standing moves `48, 48, 49, 51, 53, 55` and the blended score reaches 59 only
because sale reputation accumulates — the premium never gets the +2 on-time
step (`probe-direct-channel-season.seed1.ts`). A booked delivery
(`schedule_delivery { dest: 'direct_csa' }`) is required to earn the on-time
+2: `probe-direct-channels-2.seed1.ts` shows `nextStanding 52` and the next
price 513 instead of 511.

**Fix.**
- In `directDeliveryOutcome`, when a channel has no delivery booking concept,
  return `deliveredOnTime: true` for a settled direct sale (or have
  `sell_direct` create/settle the channel delivery row before computing
  `deliveryOutcome`), so on-time fulfilment is reachable through the sale itself;
  and
- in `sell_direct` after writing `counterpartyStanding`, expose the recomputed
  blended `getBuyerStanding(nextState, channelId).score`.

## 2. HIGH — Crop-filtered capacity readout is always empty

**File/symbol.** `src/farmbench/tools/registry/market-channels.ts` writes the
daily counter at `const key = \`${directSalesCounterKey(channelId, crop, saleUnit)}:${state.clock.yearIndex}:${state.clock.day}\``
(line 1001). `src/farmbench/tools/registry/quotes.ts#getMarketChannels` reads
`directSales[counterKey]` where `counterKey = directSalesCounterKey(...)` has no
suffix (line 322-330).

**Observed (seed 1).** After selling 100 bu: crop-filtered read `soldToday: 0`,
`remainingCapacity: 600`; unfiltered read `soldToday: 100`, `remainingCapacity: 500`
(`read_after_sale_crop_filtered` / `read_after_sale_unfiltered`).

**Fix.** Build the reader key identically in `quotes.ts:322`:
`` `${directSalesCounterKey(channel.id, channelCrop, saleUnit)}:${state.clock.yearIndex}:${state.clock.day}` ``.

## 3. MEDIUM — `CAPACITY_EXCEEDED` cites an unusable `end_day`

**File/symbol.** `src/farmbench/tools/registry/market-channels.ts:1052` sets
`enablingTool: 'end_day'`. The dispatcher only accepts `end_day` in reflection
(`src/farmbench/runner/dispatcher.ts:1467-1485`); elsewhere it returns
`NOT_IN_REFLECTION`.

**Observed (seed 1).** `capacity_exceeded_enabling` → `enablingTool: "end_day"`;
`end_day` → `NOT_IN_REFLECTION`; `advance_one_day` → `OK, day 2`
(`probe-direct-channels-3.seed1.ts`).

**Fix.** Change `enablingTool` to `'advance_one_day'` at `market-channels.ts:1052`.

## 4. MEDIUM — Certification refusal omits the enabling tool

**File/symbol.** `src/farmbench/tools/registry/market-channels.ts:604-608` returns
`{ channel, required }` for `CERTIFICATION_REQUIRED`.

**Observed (seed 1).** `food_hub_before_cert` → `data: {channel, required}` —
no `enablingTool` (`probe-direct-channels.seed1.ts`).

**Fix.** Add `enablingTool: 'apply_certification'` (and echo
`requiredCertificationId`) to the envelope.

## 5. MEDIUM — `gateSatisfied` is optimistic while the premium is withheld

**File/symbol.** `src/farmbench/tools/registry/quotes.ts#getMarketChannels`
computes `gateSatisfied = certified && !unsoundOnly` from `activeCertifications`
only (lines 341-352). `resolveCertificationSale`
(`src/farmbench/engine/certifications.ts#resolveCertificationSale`) withholds the
premium when `certificationRecordsComplete` fails.

**Observed (seed 1).** After `apply_certification local_csa`: readout
`gateSatisfied: true`; sale `OK` with `certificationPremiumPct: 0` and
`premiumWithheldReason` naming records incomplete and audit-suspended.

**Fix.** Include the record-completeness check in `gateSatisfied` and publish
`recordsComplete`, `expectedRecords`, `premiumPayable` in the channel row.

## 6. MEDIUM — `buildObservation` has no direct-channel state

**File/symbol.** `src/farmbench/engine/observe.ts#buildObservation` builds the
`sales` slice from `buildSalesObservationSlices` (`observe-views.ts:1574`) which
has no direct-channel shape, and projects `catalogues.channels` to
`id/name/channelType/cropIds` (`observe.ts:6413-6418`).

**Observed (seed 1).** `salesKeys: ["saleableLots","gradeDiscountLadder","assetSales"]`,
`channelCatalogueFields: ["id","name","channelType","cropIds"]`,
`channelCatalogueHasPremiumOrCapacity: false`, and no `sell_direct` in the
8 opportunities.

**Fix.** Add a `directChannels` slice built from `getBuyerStanding` +
`directPremiumPct` + `directSalesCounterKey`, and extend the channel projection
with `pricePremiumPct`, `dailyCapacityUnits`, `labourMinutesPerUnit`,
`requiresCertification`.

## 7. MEDIUM — Livestock direct premium ignores standing

**File/symbol.** `src/farmbench/tools/registry/market-channels.ts:1130-1135`
(livestock branch) computes `premiumPct = channelPremiumPct(...)` and
`channelRevenue = round(baseRevenue * (1 + premiumPct / 100))`; it never calls
`directPremiumPct` / `directSalePriceCents`. The crop_ids gate is also bypassed
for livestock (`!(livestockProduct && channel.channel_type === 'direct')`,
line 561).

**Observed.** Probe `probe-direct-channels-4.seed1.ts` confirms `direct_csa`
admits an eggs lot (stopped at the unrelated `TRACEABILITY_INCOMPLETE` gate);
source shows the raw premium math.

**Fix.** Use `directPremiumPct(premiumPct, standing)` in the livestock branch
and require the channel's crop_ids to include the product when it is a direct
channel.

## 8. MEDIUM — `nextStanding` misreports the standing the next sale reads

**File/symbol.** `src/farmbench/tools/registry/market-channels.ts:1419-1428`
returns `nextStanding` from the unblended `standing + delta`, while the next
sale reads `getBuyerStanding(...).score` (line 1056).

**Observed (seed 1).** Response `nextStanding: 48`; the very next sale uses
`standing: 50`.

**Fix.** Recompute the blended score after the write and publish it as
`nextStanding`.

## 9. LOW — Caller premium rejection is a generic schema error

**File/symbol.** `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`
(lines 221-236) does not include `premiumPct`.

**Observed (seed 1).** `sell_direct { premiumPct: 75 }` → `VALIDATION_ERROR`
with `ignoredArgs: ["priceCents","priceCentsPerUnit"]`; the engine price is not
reported. Passing `priceCentsPerUnit` alone → OK at 511 with
`ignoredArgs: ["priceCentsPerUnit"]`.

**Fix.** Add `premiumPct` / `premiumPercent` to `IGNORED_SALE_PRICE_ARGS` (or
return `CALLER_PRICING_IGNORED` from `sell_direct` like `sell_spot`).

## 10. LOW — Labour uses lot quantity, not channel quantity

**File/symbol.** `src/farmbench/tools/registry/market-channels.ts:1360` calls
`directLabourCostCents(labourMinutes, quantity)` while capacity uses the
converted `channelQuantity` (line 1017-1030). The livestock branch uses
`channelQuantity` (line 1078).

**Fix.** Pass `channelQuantity` at line 1360.

## 11. LOW — `sell_direct` accepts contract channels

**File/symbol.** `src/farmbench/tools/registry/market-channels.ts:549-558`
accepts `channel_type === 'direct' || channel_type === 'contract'` while the
error text says direct/food-hub. `cover_mix_service` is such a channel with no
premium/capacity/labour.

**Fix.** Restrict the branch to `direct` (or model the contract channel's terms).

## 12. LOW — Catalog `direct_local` has no premium, cap or labour

**File/symbol.** `src/farmbench/catalog/data/markets/markets.json` `direct_local`
channel.

**Fix.** Publish premium/capacity/labour for it, or remove it as a direct CSA
outlet.

---

## What is verified as working

- The premium is genuinely engine-derived and settled: `directPremiumPct` →
  `directSalePriceCents` → `settledLotPriceCents` → `sellSpotLot`; seed-1
  100 bu @ 460 base settles 511 (11% at standing 50), 513 at standing 52.
- Caller prices are refused/ignored (`CALLER_PRICING_IGNORED`-style ignore list).
- The per-channel, per-day capacity cap is enforced across crops and resets next
  day; over-capacity is rejected with no state change.
- Packing labour is a real ledger-backed cash deduction (closed-form 1,800¢/h),
  with an insufficient-cash gate.
- The certification gate really blocks `food_hub` and opens after
  `apply_certification` (32,000¢ for 40 acres).
- Every prompt-named direct-channel helper has a live caller; `markets.json`
  loads into the catalog and is exposed through `marketChannelsToolEntries`.

