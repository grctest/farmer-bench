# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the welfare value actually landing in cash, receivables, NAV or buyer standing - or is the mechanic cosmetic?

## Constraint on this re-run

The operator forbids running the test suite or a full 365-day simulation for compute reasons. This stage therefore does **not** claim a full-year run. It combines:

1. the settlement code chain (ledger / receivable / standing) with file and symbol citations;
2. the bounded fixed-seed dispatcher probes from the README;
3. an explicit list of assertions a full-year run should check.

## Where welfare value can land (code chain)

### Cash

- Product sale: `sellLivestockProduct` folds `welfareMultiplier` into `settlementStageMultiplier` (`registry-livestock-sales.ts:1226-1230`), computes `baseRevenueCents` (`1242-1245`), then posts `livestockSaleBookValueEntries(... proceedsAccountId:'cash')` through `postLedgerEntry` (`1487-1497`) and mirrors `cashCents` from the ledger (`1499-1518`).
- Live sale: `sellLivestock` multiplies the per-head price (`registry-livestock.ts:2794-2801`) and posts the proceeds (`2956-2972`).
- Auction: `welfareAdjustedAuctionBaseCentsPerHead` (`registry-livestock-depth.ts:411-414`) feeds the bid ladder and reserve; `auctionSale` nets the result and the ledger posts it (`459-478`).
- All cash is a projection of the double-entry journal (`lat.md/finance.md#Ledger`), so a premium either appears in `livestock_sales`/`cash` or it does not exist.

### Receivables

- `send_to_processing` and `processor_delivery` remove head and post the payout to `receivables` (`markets.ts:1902-1912`; `registry-livestock-depth.ts:817-829`), scheduling a pickup item due later (`markets.ts:1891-1901`, `registry-livestock-depth.ts:830-841`).
- At pickup the Night tick runs `processorPickupOutcome` (`livestock.ts:689-739`): a missed truck reschedules +3 days and cuts the amount 10-15% (`penaltyPct`, `livestock-health.ts:465-466`), with welfare below 50 raising miss probability (`livestock-health.ts:425-428`).

### NAV

- Welfare does not enter `computeNav` directly: `src/farmbench/engine/scoring.ts` values livestock through `livestockNavValueCents` / `livestockNavLines` (lines 56-57, 797-802) and the welfare premium is realised in cash, not in the holding mark. The certification card and the sale multipliers affect profit and therefore terminal NAV only through settled cash/receivables. Donated standing is neutralised in `environmentalQualityBreakdown` (`community-welfare.md#Food-bank donation outlet`).

### Buyer standing

- Processor delivery calls `recordWelfareReputation` (`markets.ts:1915`): `>= 50` gains 1-3 points, `< 50` docks 1-5 (`reputation.ts:423-441`), and the new score feeds `processorStanding.priceMultiplier` on later payouts (`markets.ts:1831-1833`, `1990`).
- Probe P6 observed standing **50 -> 52** on a welfare-80 delivery.
- Product and live sales use `recordSaleReputation` (`reputation.ts:252-259`), which ignores welfare (see stage 6 note).

## Probe evidence summary

| Evidence | What it proves |
|----------|----------------|
| P3: `sell_product` eggs, 10 units -> `revenueCents 277` (base 267) | welfare premium lands in cash |
| P4: `sell_product` spent-hens with herd alive -> 155c vs 150c; after herd gone -> 150c/head | the frozen lot score is not honoured for non-chicken lots |
| P6: `send_to_processing` -> `welfareBasePayoutCents 1504` (base 1500), standing 50 -> 52, receivable `PROC-0-1-1` | welfare premium lands in receivable and standing |
| P7: caller prices rejected/echoed | no caller price authority |
| P8: `cull_livestock` 116c vs `manage_livestock sell` 118c net on the same 120c base | one cull outlet skips the band |

## Verdict on the mechanic

**Not cosmetic.** In the main outlets the multiplier changes posted cents, receivables and standing. The failures are fidelity failures (F1, F3, F4, F2), not a dead seam.

## Assertions a full-year (`--seed 1`) run should check

1. **Monotonic premium:** for every settled livestock sale, `welfareScore > 65` implies realised revenue > the unmultiplied engine base (within rounding).
2. **Floor:** every processor delivery attempt with `welfareScore < 50` returns `DELIVERY_REJECTED` / `welfare below processor floor`, at *every* processor door (currently fails on `sell_product` pickup, F2).
3. **Carry-through:** a processed lot sold after its source herd is gone reports the lot's `processingQuality.welfareScore`, not `null` (currently fails for non-meat-chicken, F1).
4. **Source fidelity:** for a lot with complete lineage, the reported `welfareScore` equals the source herd's score (currently fails when several herds share a species, F3).
5. **Outlet parity:** `cull_livestock` and `manage_livestock action:sell` agree on the welfare band for the same herd and day (currently fails, F4).
6. **Standing sign:** processor standing delta is non-negative at `welfare >= 50` and negative below, and no product/live sale silently ignores welfare if standing is meant to be the durable signal.
7. **No stranded value:** after the last head is gone, every remaining livestock product lot is still sellable through an advertised tool (currently requires the undocumented `sell_direct` detour, F11).
8. **Annual welfare trajectory:** with daily feed/water/bedding, the herd score stays above 65 all year; without care it should cross 50 and produce the documented penalties. Probe P1-P3 suggests care is feasible on the opening farm (2000 kg ration covers ~319 days at 6.27 kg/day for 60 layers), but only a full year can prove it.

## Known limits of this audit

- No full-year run, no golden test, no property test (operator constraint).
- Welfare of dairy/beef/swine/sheep was reasoned from code, not probed end-to-end; the layer herd is the probed species.
- The web/dashboard surfaces (`src/_astro`, `src/_elysia`) were not audited; this is the agent tool surface.
