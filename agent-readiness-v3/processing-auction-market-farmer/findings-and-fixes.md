# Findings and fixes — Processing-and-auction-market farmer (v3)

All findings below were derived from current source and seed-1 public-dispatcher probes. This is a NEW scenario (prompt 73), so there are no v1/v2 findings to re-status; "still-open" items are carried from the shared post-v2 remediation context and independently re-verified here.

## Severity-ranked findings

### PA-1 — High — NEW — Buying adult sale-ready stock crashes the run on the next phase boundary

**Evidence (seed 1).** `buy_livestock species=feedlot head=20 adult:true` returned OK (`herdId:'H-002'`, `costCents:2,400,000`), then the very next `end_phase` threw:

```
TypeError: genetics record H-001-P0-1-1 is invalid
  at assertGeneticsRecord (.../state/invariants-advanced-systems.ts:887)
  at assertStateInvariants (.../state/invariants.ts:143)
  at runScheduler (.../scheduler/index.ts:681)
  at runTick (.../tick.ts:92) -> endPhase (.../facade.ts:281)
```

Without `adult:true` the same purchase and subsequent phases succeed. Cause: `buyLivestock` sets `ageDays = max(450, ...)` for adults (`src/farmbench/tools/livestock/registry-livestock-sales.ts:874-884`) and computes `bornOrdinal = clockOrdinal - ageDays`, giving `bornYearIndex = -2` at day 1 (`:988-1002`); `assertGeneticsRecord` requires `optionalDate(bornYearIndex, bornDay)` and `isYear` requires `>= 0` (`src/farmbench/engine/state/invariants-advanced-systems.ts:869-889,1094-1105,1127-1129`).

**Why it matters here.** A cull-and-meat seller must assemble sale-ready adults; buying them is the obvious first action after orientation, and it silently poisons the run. The only safe source of saleable head is the pre-seeded starter layer herd.

**Exact fix.** In `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:988-1002`), clamp `bornOrdinal` to `Math.max(1, ...)` before deriving `bornYearIndex`/`bornDay`, or omit the genetics record for purchased adults and record only a purchase event. Add a regression test: buy `adult:true` stock, call `endPhase`, assert state invariants hold and `finance.cashCents` equals ledger cash. Cite `lat.md/livestock.md#Livestock and apiary#Herds`.

### PA-2 — High — NEW — Auction fees, reserve and bid spread are caller-supplied; spread is uncapped (cash mint)

**Evidence (seed 1).** Default 5-head starter-layer auction at day 8:

```
sold:true, winningBidCentsPerHead:499, grossCents:2495, commissionCents:50,
shrinkCents:62, yardageCents:750, netCents:1584,
feeSchedule:{commissionBps:200, yardageCentsPerHead:150,...}
```

Same herd, one head, caller params `bidSpreadFraction:200, commissionBps:0, yardageCentsPerHead:0, shrinkPct:0, reserveCentsPerHead:0`:

```
sold:true, winningBidCentsPerHead:12619, grossCents:12619, commissionCents:0,
shrinkCents:0, netCents:12240,
feeSchedule:{commissionBps:175, yardageCentsPerHead:150,...}   // nominal, not applied
```

**Cause.** `manageLivestockDepth` forwards `bidSpreadFraction`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct` and `reserveCentsPerHead` from tool args into `auctionBidsFromPrice`/`auctionSale` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:306-331`). `auctionBidsFromPrice` only rejects negative/non-finite spread (`src/farmbench/engine/livestock-processing.ts:354-377`); `auctionSale` bounds commission to 0..10000 bps and shrink to 0..100% but otherwise honors the caller (`:105-124`). The returned `feeSchedule` is the engine's nominal schedule, not the amounts charged (`:296-303,376-393`).

**Why it matters.** Auction net can be inflated ~39× with no underlying stock change, defeating the whole "route for best net price" premise and invalidating any profit claim. This is distinct from, and worse than, the already-fixed caller-*product-price* rejection in `sell_product` (`PRODUCT_PRICE_ARGS`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:97-107,153-165`): that fix covered product sales, not the raw-animal auction action.

**Exact fix.** Treat auction economics as engine-owned. In `src/farmbench/tools/livestock/registry-livestock-depth.ts:294-331`, drop caller `commissionBps`/`yardageCentsPerHead`/`shrinkPct`/`reserveCentsPerHead`; always use `auctionFeeSchedule`'s values, a published shrink constant, and a catalog-derived reserve. In `src/farmbench/engine/livestock-processing.ts:354-365`, clamp `spreadFraction` to a published range (e.g. `[0, 0.5]`) instead of any non-negative number. Return the **applied** fee schedule in `data`. Add a regression test with exploit arguments asserting net ≤ a catalog-derived ceiling and that `feeSchedule` matches the posted cash delta. Cite `lat.md/livestock-systems.md#Movement, processing, and reportables`.

### PA-3 — Medium — NEW — `send_to_processing` bypasses the arrival standstill enforced by the other outlets

**Evidence.** A feedlot herd bought at day 1: `manage_livestock action=auction` → `STANDSTILL_BLOCK {daysRemaining:5}` and `action=processor_delivery` → `STANDSTILL_BLOCK`; `send_to_processing species=feedlot headCount:5` on the same herd → OK, receivable 748,462c. `send_to_processing` has no `arrivalStandstill` call (`src/farmbench/tools/registry/markets.ts:1380-1438`), while both depth actions do (`src/farmbench/tools/livestock/registry-livestock-depth.ts:215-229,413-427`).

**Exact fix.** Add the same standstill guard after herd lookup in `send_to_processing`, returning `STANDSTILL_BLOCK` with `daysRemaining`; add a three-outlet day-1 fixture. If the divergence is intentional, document it in `lat.md/livestock-systems.md#Movement, processing, and reportables` and publish it in orientation.

### PA-4 — Medium — NEW — Weight advice rejects layers and mislabels sub-target cattle as "sell"

**Evidence.** `manage_markets action=weight species='layer'` → `VALIDATION_ERROR {species:'layer'}`; `species='feedlot', weightKg:470` → `{cls:'target', advice:'sell', targetKg:620}`. `weightClassAdvice` only accepts `'cattle'|'hog'` (`src/farmbench/engine/market-rhythm.ts:150-162`), `WEIGHT_CLASSES` has only those keys (`:30-33`), and the middle band is unconditionally `target/sell` regardless of `targetKg` (`:155-161`). The tool's species normalization rejects layer/broiler/sheep (`src/farmbench/tools/registry/market-rhythm.ts:64-75`) even though `COHORT_MARKET_WEIGHT_KG` publishes their targets (`src/farmbench/engine/livestock-health.ts:162-166`).

**Exact fix.** Extend the class table and species union with layer/broiler/sheep; make `cls`/`advice` depend on `targetKg` (below target → `wait` with `daysToMarket` when available; at/above → `sell`; above `heavyKg` → `heavy/sell` with discount warning). Cite `lat.md/events-markets.md#Markets and risks#Market report rhythm`.

### PA-5 — Medium — still-open — Caller-trusted `withdrawalTicks`

**Evidence.** `manage_livestock action=treat product='antibiotic-la' withdrawalTicks:0` → OK with `withdrawalTicks:0, doseAssessment:'on_label'`; immediate `send_to_processing` → OK. With `withdrawalTicks:72` the same call correctly returns `WITHDRAWAL_BLOCKED`. The catalog label default is bypassed by the caller. Same defect as FS-1 in the food-safety audit; re-verified here on the outlet path.

**Exact fix.** Resolve withdrawal length from the catalog label by `product` in the `treat` action (`src/farmbench/tools/livestock/registry-livestock-followups.ts`) and ignore/clamp the caller value. Cite `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` and `lat.md/livestock-systems.md#Livestock systems#Disease and health`.

### PA-6 — Medium — NEW — Observation omits outlet-specific orientation

**Evidence.** `buildObservation` output keys (seed 1) contain no slot calendar, fee preview, gate clock or weight advice; only `readiness.herdCare[].withdrawalTicks` (`src/farmbench/engine/observe.ts:643,811-814`), a `marketReport` of `{enabled,appliedReports}` (`:1194`), and one generic `livestock_processing` opportunity (`src/farmbench/engine/profit-opportunities.ts:132-136`). The agent must already know `get_processor_queue`, `get_herd_status` and `manage_markets weight` exist.

**Exact fix.** Add `Observation.outlets` with `remainingToday`/`nextSlotDay`, current `auctionFeeSchedule`, per-herd withdrawal/standstill countdowns, weight-class advice, and outstanding processing receivables with `dueDay`. Cite `lat.md/tools.md#Agent tools#Observations`.

### PA-7 — Low — NEW — No live-animal cash bid

**Evidence.** `manage_markets action=bid crop='cattle'` → `bidCents:null`; `cashBidCents` looks up crop keys only (`src/farmbench/engine/market-rhythm.ts:132-147`). There is no spend-hen/carcass quote to compare with processor or auction net.

**Exact fix.** Add species/product bid keys sourced from catalog prices plus a seeded live-animal bid stream, or a `get_livestock_bid` tool.

### PA-8 — Low — NEW — Processor capacity never binds

**Evidence.** `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`src/farmbench/engine/livestock-processing.ts:24`); starter herd 60 head; `send_to_processing headCount:600` returned `INSUFFICIENT_INVENTORY`, never `NO_DELIVERY_SLOT`. The `queued` branch of `processorDeliverySlots` (`:263-271`) is not exercised by realistic play.

**Exact fix.** Calibrate capacity to herd scale or make it state-derived and published; add a fixture where two herds exceed it.

### PA-9 — Low — NEW — Processor weight/welfare and grade gates are bypassable or absent

**Evidence.** `send_to_processing` never calls `processorDeliveryAcceptance` (`src/farmbench/tools/registry/markets.ts:1442-1454`), so `DELIVERY_WELFARE_FLOOR` and under/overweight checks (`src/farmbench/engine/livestock-processing.ts:306-351`) are skipped on the main path. On the secondary path, `minWeightKg`/`maxWeightKg` default to `0`/`10_000` and are caller-overridable (`src/farmbench/tools/livestock/registry-livestock-depth.ts:438-439`). `qualityAdjustedPriceCents`/`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:60-68,104-172`) grade crop/product lots, not raw-animal payouts.

**Exact fix.** Route both processor paths through `processorDeliveryAcceptance` with engine-derived bounds and grade-adjusted per-head prices; remove caller weight overrides.

### PA-10 — Medium — still-open — No profitability floor

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents: -5634594, profitable:false`; seeds 2/3 also negative. Root `README.md:3-5` disclaims profitability. Confirmed unresolved by the brief's current-state context.

**Exact fix.** Requires external economic data / product decision on fixed-cost and yield calibration (no arbitrary constants). Add an `outlet_only` reference driver that isolates routing net from background burn once calibration lands. Cite `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes`.

## Verified working (no fix required)

- **POS-1 — FIXED (verified).** `send_to_processing` pays layers at `spent-hens` per head and feedlot/swine/broiler at dressing-weighted carcass value, never cull-cow for a layer (`src/farmbench/tools/registry/markets.ts:1484-1506`); `process_livestock` maps species→product via `CULL_PRODUCT_BY_SPECIES` (`src/farmbench/engine/animal-enterprises.ts:48-56`) and validates `animal.products` (`src/farmbench/tools/registry/animal-care.ts:798-814`); `sell_product` rejects caller price arguments (`src/farmbench/tools/livestock/registry-livestock-sales.ts:97-107,153-165`); withdrawal/quarantine blocks return hard codes on both paths; processor receivables settle to cash on their due day (`src/farmbench/engine/market-system.ts:601-621`); ledger invariants hold across the probe.
- Auction fee math, reserve failures, repeat-seller discounts and seeded bid ladders work when caller parameters are left at defaults (`src/farmbench/engine/livestock-processing.ts:47-180,354-378`).
- Movement certificates and reportable standstills are wired (`src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `src/farmbench/engine/livestock-reportable.ts#orderStandstill`).

## Out-of-scope residuals noted

- The starter layer herd fell from 60 head (day 1) to 6 head (day 8) with no sales in one probe, and `healthPct:0`/`conditionScore:1`; feeding, health and mortality are explicitly out of scope for this persona but affect how much sale-ready stock exists.
- Residue-test-before-quarantine ordering and the missing proactive quarantine action are carried from the food-safety audit (FS-4/FS-6); they touch the `process_livestock`→`sell_product` lot exit, not the raw-animal paths that are the focus here.
