# Findings and fixes — processing-and-auction-market farmer (v4)

Statuses re-derived against current source on 2026-11-24. v1/v2/v3 findings were consulted; every symbol was re-opened and the auction-fee, birth-date, processor-acceptance, cash-bid and withdrawal fixes were re-probed with seed 1 (`/tmp/opencode/v4-probe*.ts`). Long 365-day profit runs were not re-executed.

## Ranked findings

### PA-1 — High — FIXED — adult stock purchase no longer crashes the run

**Current evidence.** `buyLivestock` maps `adult:true` to `ageDays ≥ 450` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1085-1095`); `purchaseBirthDate` (`src/farmbench/engine/livestock-cohorts.ts:843-852`) clamps `bornYearIndex ≥ 0` and `bornDay ∈ [1,365]` before the genetics record is appended (`registry-livestock-sales.ts:1200-1213`). Seed-1 probe: adult dairy purchase + `end_phase` → OK.
**Fix applied (v3 remediation, confirmed).** Clamp at purchase.

### PA-2 — High — FIXED — auction economics are engine-owned

**Current evidence.** `manageLivestockDepth` now collects caller auction-economics keys only to report them as ignored: `auctionEconomicsArgs` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:312-341`), with `bidSpreadFraction` clamped to `[0, AUCTION_BID_SPREAD_FRACTION]` (`:319-336`). `auctionSale` is called with `feeSchedule.commissionBps`, `feeSchedule.yardageCentsPerHead`, the published `AUCTION_SHRINK_PCT` and a catalog-derived reserve (`:342-358`). The result reports `appliedBidSpreadFraction`, `feeSchedule`, `appliedFees`, `appliedArgs` and `ignoredArgs` (`:414-430`). Seed-1 probe with `bidSpreadFraction:200, commissionBps:0, yardageCentsPerHead:0, shrinkPct:0, reserveCentsPerHead:0` → `winningBidCentsPerHead: 526`, `netCents: 341`, `appliedBidSpreadFraction: 0.16`, nominal `commissionBps: 200` — the ~12,240 c cash mint is gone.
**Fix applied.** Engine-derived fees + bounded spread + applied/ignored reporting.

### PA-3 — Medium — still-open — processor path bypasses arrival standstill

**Evidence.** `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1380-1454`) has no `arrivalStandstill` call, while both depth outlets do (`registry-livestock-depth.ts:223-237,451-465`). Seed-1 probe: a feedlot herd bought that day → `send_to_processing` OK (receivable 748,462 c, `remainingToday: 495`) but `auction` → `STANDSTILL_BLOCK {daysRemaining:6}`.
**Exact fix.** Add the same standstill guard after herd lookup in `send_to_processing`, returning `STANDSTILL_BLOCK` with `daysRemaining`; add a three-outlet day-1 fixture.

### PA-4 — Medium — still-open — weight advice rejects layers, mislabels sub-target cattle

**Evidence.** `weightClassAdvice` accepts only `cattle|hog` (`src/farmbench/engine/market-rhythm.ts:150-162`, classes at `:30-33`); the tool normalizes species and rejects layer/broiler/sheep (`src/farmbench/tools/registry/market-rhythm.ts:64-75`) even though `COHORT_MARKET_WEIGHT_KG` publishes their targets (`src/farmbench/engine/livestock-health.ts:162-166`). Seed-1 probe: `action=weight species=layer` → `VALIDATION_ERROR {species:'layer'}`.
**Exact fix.** Extend the class table and species union; derive `cls`/`advice` from `targetKg` (below → wait, at/above → sell, above heavy → heavy/sell with discount warning).

### PA-5 — Medium — FIXED — withdrawal length is no longer caller-trusted

**Current evidence.** The treat action reads `withdrawalTicks` as a *request* (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:956,977-980`) and rejects a value below the catalog label minimum with `WITHDRAWAL_TOO_SHORT {requestedWithdrawal, minimumWithdrawalTicks}` (`:996-1017`). The stored value is `max(requestedWithdrawal, precision.withdrawalTicks)` (`:1018-1021`).
**Fix applied.** Label-derived floor; caller zeroing blocked.

### PA-6 — Medium — still-open — no outlet orientation in observation

**Evidence.** `buildObservation` still exposes only `readiness.herdCare[].withdrawalTicks`, a generic `marketReport` of `{enabled, appliedReports}`, and a generic `livestock_processing` opportunity; no `Observation.outlets` with slot calendars, fee schedules, gate countdowns or weight advice. The seed-1 probe's available-tool list requires the agent to already know `get_processor_queue`, `get_herd_status` and `manage_markets weight` exist.
**Exact fix.** Add `Observation.outlets` with `remainingToday`/`nextSlotDay`, the current fee schedule, per-herd withdrawal/standstill countdowns, weight-class advice and outstanding receivables with `dueDay`.

### PA-7 — Low — FIXED — live-animal cash bid exists

**Evidence.** `src/farmbench/engine/market-rhythm.ts:26` includes a `livestock_on_feed` report for `cattle`/`hog`, and `cashBidCents` (`:132-147`) now returns a price; seed-1 probe `manage_markets action=bid crop=cattle` → `bidCents: 147342` (v3 returned `null`).
**Fix applied.** Livestock bid keys sourced from catalog prices.

### PA-8 — Low — still-open — processor capacity never binds

**Evidence.** `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`src/farmbench/engine/livestock-processing.ts:29`); the seed-1 probe shows `remainingToday: 495` after a 5-head delivery, and oversized `headCount` fails `INSUFFICIENT_INVENTORY` before any capacity check.
**Exact fix.** Calibrate capacity to herd scale or make it state-derived and published; add a two-herd overflow fixture.

### PA-9 — Low — FIXED — processor acceptance gate enforced

**Current evidence.** `send_to_processing` calls `processorDeliveryAcceptance` (`src/farmbench/tools/registry/markets.ts:1081-1110`) and applies `deliveryAcceptance.priceMultiplier`; rejections return the reasons (`:1094-1103`), and the result carries `deliveryAcceptance` (`:1193-1197`). The seed-1 probe shows `deliveryAcceptance.accepted: true`, `publishedWelfareMultiplier` applied.
**Fix applied.** Main path now routed through the acceptance helper; caller weight overrides on the secondary depth path remain a residual.

### PA-10 — Medium — still-open (improved) — no profitability floor reward for routing

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents: -478835, profitable: false`; seeds 2/3 positive. `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`). No outlet-only reference driver isolates routing net from background burn. A 365-day outlete comparison was not re-run in v4.
**Exact fix.** Requires external economic data / product decision on fixed-cost and yield calibration; add an `outlet_only` reference driver after calibration.

## Verified working (POS-1, FIXED)

Spent-hen/graded-carcass per-head pricing, caller-price rejection on `sell_product`, species→product cull mapping, withdrawal/quarantine hard codes, receivable settlement to cash on the due day (`src/farmbench/engine/market-system.ts:601-621`), and auction fee math at default parameters all remain live.

## v3 findings now closed by applied fixes

PA-1 (adult birth date), PA-2 (auction cash mint), PA-5 (withdrawal length), PA-7 (live-animal bid) and PA-9 (processor acceptance) are verified fixed. PA-3, PA-4, PA-6, PA-8 and PA-10 remain open; none regressed. PA-10 is materially improved (seed-1 loss reduced from −5.6M c to −478,835 c).
