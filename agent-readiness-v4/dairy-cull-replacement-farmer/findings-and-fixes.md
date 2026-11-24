# Findings and fixes — dairy-cull and replacement farmer (v4)

All statuses were re-derived against current source on 2026-11-24. v1/v2/v3 findings were consulted; no line number or status was carried forward without re-verification. Seed-1 probes are under `/tmp/opencode/v4-probe*.ts`; long 365-day comparisons are source-verified plus the current published baseline, not re-executed.

## Ranked findings

### DCR-01 — Critical — FIXED — adult replacement purchase is invariant-valid

**Current evidence.** `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1085-1095`) sets `ageDays = max(450, …)` for `adult:true`; the new-herd branch writes `daysSinceBirth: ageDays` (`:1174`) and `purchaseBirthDate` (`src/farmbench/engine/livestock-cohorts.ts:843-852`) clamps `bornYearIndex = max(0, floor(ordinal/365))` and `bornDay = max(1, min(365, rawDay))`. Seed-1 probe: `buy_livestock {speciesId:'dairy_cow', head:5, adult:true, bred:true}` → OK, then `end_phase` → OK.
**Fix applied (v3 remediation, confirmed).** Clamp at purchase; do not emit a pre-year birth date.

### DCR-02 — Critical — still-open — age-less purchases remain newborns

**Evidence.** With no `ageDays`, `registry-livestock-sales.ts:1174` omits `daysSinceBirth`, so the herd starts at age 0; v3's unfed/fed attrition probes were not re-run. DCR-01 gives an honest adult path, but a bare buy still sinks a replacement strategy.
**Exact fix.** Make `daysSinceBirth` mandatory for cattle buys (or default to a mature age), and add a 30-day survival assertion for a bought adult at baseline feed.

### DCR-03 — High — still-open — standstill bypassed by two outlets

**Evidence.** `arrivalStandstill` is enforced by `manage_livestock sell` (`src/farmbench/tools/livestock/registry-livestock.ts:1250`) and by auction/processor_delivery (`src/farmbench/tools/livestock/registry-livestock-depth.ts:223-237,451-465`). `cull_livestock` calls only `saleGateForHerd` (`src/farmbench/tools/registry/animal-care.ts:627-636`), and `send_to_processing` has no `arrivalStandstill` call (`src/farmbench/tools/registry/markets.ts:1380-1454`). Seed-1 probe: fresh feedlot herd → `send_to_processing` OK (receivable 748,462 c) while `auction` → `STANDSTILL_BLOCK {daysRemaining:6}`.
**Exact fix.** Add `arrivalStandstill`, `herdQuarantined` and `checkLivestockSaleAllowed` to both handlers with published codes; add a three-outlet day-1 fixture.

### DCR-04 — High — still-open — arrival clock invisible

**Evidence.** `foundation.ts#herdStatus` uses `standstillStatus(herd)` (reportable-disease standstill) at `src/farmbench/tools/registry/foundation.ts:257`; no `arrivalStandstill` call exists in `observe*.ts` or `foundation.ts`. The new `care.reserves` alerts in herd status do not name the arrival block.
**Exact fix.** Publish `arrivalStandstill(...)` in `herdStatus` and `get_livestock_movements`, and add an `arrival_standstill` observation alert naming the blocked outlets and clear day.

### DCR-05 — High — still-open (partial) — no dedicated housing read; cap needs explicit id

**Evidence / limits.** `get_herd_status` now returns a `housing` projection (`mode`, `occupancyHead`, `capacityHead`, `bunkCode`; seen in a seed-1 probe), which partially closes the observability gap. There is still no `get_housing_status` tool, and `buyLivestock` only calls `checkHousingCapacity` when a `housingStruct` is found (`registry-livestock-sales.ts:1040-1084`); a bare buy reaches the species cap.
**Exact fix.** Add `get_housing_status` with free stalls and default `buy_livestock` to the single active facility when one exists.

### DCR-06 — Medium — still-open — replacementRate dead

**Evidence.** `replacementRate` / `DEFAULT_REPLACEMENT_RATES` (`src/farmbench/engine/livestock-genetics.ts:18-23,251-267`) have no consumers in `tools/` or `observe*.ts` (a different `replacementRate` exists in `livestock-growth.ts` but is not exposed as a cull target).
**Exact fix.** Wire the genetics value into `getGeneticsStatus`/`get_herd_status` and `buildObservation` as `replacementTargetHead` with a `replacement_due` alert.

### DCR-07 — Medium — FIXED (residual legacy callers) — calibrated dry-off

**Evidence.** `dairyDryOffDue` is used by the night pass (`src/farmbench/engine/livestock-tick.ts:665,667,1055`); a priced `dry_off` action uses `dryOffEconomics` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:137`). Residual legacy `shouldDryOff` callers remain at `src/farmbench/engine/livestock-breeding.ts:239` and `src/farmbench/engine/observe-alerts.ts:888`.
**Exact fix (residual).** Replace those two sites.

### DCR-08 — Medium — still-open — fee/spread mechanics only on auction

**Evidence.** `auctionFeeSchedule`/`auctionSale`/`auctionBidsFromPrice` (`src/farmbench/engine/livestock-processing.ts:80,128,384`) are called from `registry-livestock-depth.ts:304-358`; `cull_livestock` settles at `cull-value-default` (seed-1 probe payout 233 c) and `send_to_processing` at graded carcass value.
**Exact fix.** Share one `cullSettlementCents` seam and report fees/spread on every outlet.

### DCR-09 — Medium — FIXED (residual: capacity non-binding) — processor acceptance gate live

**Evidence.** `send_to_processing` now calls `processorDeliveryAcceptance` (`src/farmbench/tools/registry/markets.ts:1081-1110`) and reports `deliveryAcceptance.accepted`/`priceMultiplier`/`reasons` (`:1193-1197`); the seed-1 probe shows `deliveryAcceptance.accepted: true`. `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`src/farmbench/engine/livestock-processing.ts:29`) still leaves `remainingToday: 495` for a small herd.
**Exact fix (residual).** Scale capacity to herd scale or make it state-derived and published; add a two-herd overflow fixture.

### DCR-10 — Medium — still-open — cull signals absent from observation

**Evidence.** `get_herd_status` now carries `conditionScore`, `reserves.feedDaysRemaining`, `withdrawal` and `housing`, but no cull value or arrival-standstill clock; `buildObservation`'s herd projection likewise has no `cullValueCents` or `replacementTargetHead`.
**Exact fix.** Add those fields plus a `preview_cull` dry-run.

### DCR-11 — Medium — still-open (partial) — cull chain discoverability

**Evidence.** The enabling-tool hint now exists: `collectLivestock` returns `enablingTool: 'process_livestock'` for a non-collectable cull product (`src/farmbench/tools/livestock/registry-livestock.ts:609-622`). The `process_livestock → sell_product` chain itself is unchanged and still requires an explicit `herdId`.
**Exact fix.** Add `enablingTool: 'process_livestock'` to the cull-product sale rejection and validate `herdId` in the error payload.

### DCR-12 — High — still-open (improved) — turnover not rewarded

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents: -478835, profitable: false`; seeds 2/3 positive. The v3 365-day turnover-vs-hold comparison was **not re-executed** in v4. `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` is enforced (`scripts/check-reference-year.ts:13`), but no `cull_cycle_profit` readout exists.
**Exact fix.** Resolve DCR-01/02 first (done for 01), then recalibrate fixed costs/yield from external data, add a cheaper milking path and publish a `cull_cycle_profit` figure.

### DCR-13 — Low — FIXED — argument vocabulary discoverable

**Evidence.** A seed-1 `exportToolSchemas()` probe shows `manage_livestock`/`buy_livestock` now expose `species`, `speciesId`, `head`, `inventoryLotId`, `product`, `herdId`, `certificateId`, `withdrawalTicks`, etc.; the tool description (`src/farmbench/tools/livestock/livestock.ts:17`) enumerates the actions.

### DCR-14 — Medium — still-open — processor skips movement gates, books a receivable

**Evidence.** `send_to_processing` (`markets.ts:1363-1614`) still has no `issueMovementCertificate`/`appendHerdMovement` call and books a receivable due days later (seed-1 probe: `scheduledId: "PROC-0-1-1"`, `dueDay: 15`). Sell paths skip certificates (see MVC-1 in the movement audit).
**Exact fix.** Call the movement helpers and standstill gate; offer a priced early-settlement factor.

## v3 findings now closed by applied fixes

DCR-01 (adult birth date), DCR-07 (main dry-off path), DCR-09 (processor acceptance gate), DCR-13 (schema vocabulary), plus the previously fixed cull pricing/lot minting/alias settlement/opportunity ranking. DCR-02, 03, 04, 05, 06, 08, 10, 11, 12 and 14 remain open; none regressed. DCR-09 and DCR-12 are materially improved (engine acceptance gate; baseline no longer −5.6M c).
