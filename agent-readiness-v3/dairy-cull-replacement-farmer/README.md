# Dairy-cull and replacement farmer — scenario readiness (v3 fresh audit)

## Scope

One narrow strategy audited over a full 365-day season on the public tool surface: a herd-turnover manager whose edge is the replacement ladder — cull on value, rear or buy replacements, and keep every stall filled with a productive milker. Crop, apiary, greenhouse, household and succession tech trees are out of scope except where they house, feed or carry cattle. Mate selection, ration formulation, health programmes and milk processing are out of scope except where a turnover decision changes them. No v1/v2 folder exists for this prompt (prompt 72); this is a first-pass re-analysis derived from current code and seed-1 probes only.

## Method

1. Read all non-test `lat.md/*.md` docs plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with emphasis on `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/simulation.md`, `lat.md/scheduler.md`, `lat.md/tools.md`, `lat.md/scoring.md` and `lat.md/nutrient-herd-detail.md`.
2. Skimmed the related v3 `cow-farmer` and `breeding-genetics-farmer` folders for context; no findings were copied.
3. Traced each stage from registry entry to handler, engine system, ledger, inventory and observation.
4. Ran seed-1 probes through `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no live model provider): tool discovery/orientation; purchase and housing cap; same-day sale attempts through four outlets; post-standstill outlets; cull-product minting and sale; arrival/mortality trajectories; and a 365-day fed turnover-vs-hold comparison. Probes were written outside the repo.

## Fresh bottom line

**What works now.** The cull-to-cash path is real and engine-priced: `cullValueCents`/`defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:78,104,136`) settle `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:688-733`) and `manage_livestock sell` (`src/farmbench/tools/livestock/registry-livestock.ts:1202-1225`); caller price marks are ignored and reported. `process_livestock` mints a saleable `cull-cow` lot and `sell_product` settles it with welfare/friction (`src/farmbench/tools/registry/animal-care.ts:761-907`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:145`). The auction outlet is fully wired: arrival standstill, quarantine, withdrawal, `auctionFeeSchedule`, `auctionSale` and seeded `AUCTION_BID_SPREAD_FRACTION` bids (`src/farmbench/tools/livestock/registry-livestock-depth.ts:199-324`). `buy_livestock` enforces `checkHousingCapacity` when a `housingId` is supplied (probe: `HOUSING_FULL` for 6 head into a 5-head facility). Profit opportunities now rank `dairy` and `livestock_processing` once a herd exists.

**What breaks now.** There is no way to buy a mature productive milker: `adult:true` or any `ageDays` greater than the run day writes a negative `bornYearIndex` and hard-crashes the next tick (DCR-01, Critical). Purchased stock without an age is treated as newborn and dies out within days even when fed (DCR-02, Critical). The six-day arrival standstill is enforced by `sell` and `auction` but bypassed by `cull_livestock` and `send_to_processing` (DCR-03, High), and no read view surfaces the countdown (DCR-04, High). No tool reports housing occupancy or empty stalls (DCR-05, High). `replacementRate` is dead and dry-off still uses the legacy 305-day threshold (DCR-06/DCR-07, Medium). A fed 365-day probe ended with NAV down about $46k in both turnover and hold strategies, and turnover burned cash faster ($0 vs ~$26k) without earning cull revenue — turnover is cosmetic, not rewarded (DCR-12, High). Fixed-cost/yield calibration has no profitability floor, so no seed clears a real profit bar.

## Findings at a glance

Severity: **Critical** blocks a 365-day season or the core buy-cull-replace loop; **High** major advertised capability dead, unusable or misleading; **Medium** partial/dead mechanics or hidden state; **Low** schema/doc drift with small agent impact. Status is **NEW** (first audit for this scenario) or **still-open** (inherited from related v3 audits and re-verified here); **FIXED** marks a post-v2 remediation verified in current code.

| ID | Severity | Status | Summary |
|---|---|---|---|
| DCR-01 | Critical | NEW | `buy_livestock` with `adult:true` or `ageDays > run day` writes an invalid genetics birth date and crashes the next tick |
| DCR-02 | Critical | NEW | Age-less purchased dairy stock is treated as newborn; herd collapses within days/weeks even when fed |
| DCR-03 | High | NEW | Arrival standstill bypassed by `cull_livestock` and `send_to_processing` |
| DCR-04 | High | NEW | Arrival standstill never surfaces in `get_herd_status` / `get_livestock_movements` / observation |
| DCR-05 | High | NEW | No housing-status or empty-stall read; buy-time cap gate only fires when caller supplies `housingId` |
| DCR-06 | Medium | still-open (BG-12/F21) | `replacementRate`/`DEFAULT_REPLACEMENT_RATES` have no callers; no replacement target for the agent |
| DCR-07 | Medium | still-open (F5) | Dry-off uses legacy 305-day threshold; calibrated `dairyDryOffDue` imported but unused |
| DCR-08 | Medium | NEW | Auction fees/bid spread live only in the auction path; cull and processor outlets settle at flat catalog cull value |
| DCR-09 | Medium | NEW | 500-head processor capacity is non-binding for dairy; `processorDeliveryAcceptance` gates unused by `send_to_processing` |
| DCR-10 | Medium | NEW | Observation `herds` view omits condition, SCC, cull value, standstill clock and feed reserve; no cull-signal alerts |
| DCR-11 | Medium | NEW | Cull sale is a two-step `process_livestock`→`sell_product` chain with no advertised enabling tool |
| DCR-12 | High | NEW | Fed 365-day turnover is cash-negative and no more profitable than holding; no profitability floor |
| DCR-13 | Low | NEW | Handler argument vocabulary (`product`/`quantity`, `inventoryLotId`, `herdId`, `species`) undiscoverable from descriptions |
| DCR-14 | Medium | still-open (F7/F19) | `send_to_processing` books a 14-day receivable and skips movement certificates / `appendHerdMovement` |

Fixed and verified in current code (inherited post-v2 fixes): engine-derived cull pricing with caller-price rejection; `process_livestock` cull-lot minting; `sell_product` alias settlement; livestock-first opportunity ranking; livestock tool gating before a herd exists; all three `HOUSING_KINDS`-consistent housing helpers.

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Cull signals | [stage-2-cull-signals.md](stage-2-cull-signals.md) |
| 3. Replacement sourcing | [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) |
| 4. Arrival discipline | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) |
| 5. Cull outlets | [stage-5-cull-outlets.md](stage-5-cull-outlets.md) |
| 6. Rate pressure | [stage-6-rate-pressure.md](stage-6-rate-pressure.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

Each stage document follows: intended behavior (`lat.md`) → what works now → what is broken/missing now (current `src` + probe evidence) → exact fixes.
