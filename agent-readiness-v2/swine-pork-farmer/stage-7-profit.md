# Stage 7 — Profit

The agent must be able to turn a 365-day pig-only season into a positive NAV after feed, housing, health and processing costs. Design intent: NAV is the single scored source of truth (`lat.md/scoring#NAV and outcomes`), cost/revenue paths settle through the ledger (`lat.md/finance#Ledger`), and the scripted reference year should be reproducible evidence (`lat.md/season-workflows#Reports`, root `README.md:3-5`).

## Intended behavior

- A competent grow-out (buy weaners, feed to market weight, process/sell) should recover variable costs and contribute to fixed costs; NAV = terminal assets − liabilities on the holding basis (`src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`).
- The reference driver result is published in `docs/reference/scripted-year-baseline.json` as evidence, not a profitability claim (root `README.md:5`).

## What works now (verified seed 1)

- A full pig-only season is **playable through the dispatcher**: with daily feed + water, 40 bought hogs grew 60 → 140 kg (capped) by ~day 102 when the full ration was declared, stayed at health 100, and `send_to_processing`/`process_livestock` settle real cash receivables.
- Ledger postings are balanced throughout: purchase, feed orders, sale receivables and processing all post to `cash`/`livestock`/`receivables`/`livestock_sales`, and the run advanced 365 days with no invariant crash.
- Cash from all settled sales is real (`sell_product` 75¢/lb × quantity; `send_to_processing` weight × headcount), so there is no "notice-only" revenue in the live-hog path.

## Profit result (seed-1 probe)

A 365-day pig-only driver (buy 40 at 30,000¢/head, order grain/soy/mineral, feed + water daily, process the surviving herd at day 240) ended:

- Opening NAV **27,486,000¢**
- Terminal NAV **20,626,803¢**
- Profit **−6,859,197¢** (about −$68.6k)

The day-240 processing call returned `INSUFFICIENT_INVENTORY` because the unattended herd had fallen below the requested headcount, so the run booked essentially no livestock-sale revenue against a full year of feed, purchase and household costs. Even a perfectly executed season cannot clear the spread: purchase is **30,000¢/head** (`src/farmbench/catalog/data/animals/animals.json:110`) while a 140 kg hog at 75¢/lb × 74% dressing pays roughly **12,000¢/head** (`src/farmbench/tools/registry/markets.ts:1359-1375`). Fixed household draw and feed costs add thousands more. This matches the program's published finding that the reference loses ~$50k/yr on all seeds with no profitability floor (`agent-readiness/implementation-status.md:183`, root `README.md:3`).

## What is broken or missing now

- **SP-5 (High, STILL OPEN) — fixed-cost / yield calibration.** Weaner purchase price and feed economics are uncalibrated against the catalog pork price; there is no pig-positive reference scenario and `scripts/check-reference-year.ts` has no profitability floor. The feed-conversion path is also mis-wired (SP-7) and the documented ration is half-penalized (SP-1), compounding the loss.
- **SP-5 (cont.) — no revenue from curing (SP-4) or daily pork product** (SP-3), so potential value-added margin is unreachable.
- **Scoring drift:** the scoring model collects no NAV bucket for automation/sensor capital (out of scope for a pig-only farm, but relevant to any mitigation via capital), and `get_advice`/`executeCommand` remain intentionally unwired (`agent-readiness/implementation-status.md:181-184`, `lat.md/agent-readiness#Adaptive strategy-switching farmer`).
- **v1 F6 status:** confirmed still open, but the number differs from v1's −9,942,208¢ because the probe herd died off; both show a large loss.

## Exact fixes

1. Recalibrate `swine.purchase_price_cents_per_head` (`src/farmbench/catalog/data/animals/animals.json:110`) to weaner/grower economics (or scale it with weight/age), and align the catalog `pork` price, FCR and market weight so a well-run grow-out is net-positive before fixed costs. Wire `feedForGainKg` (FCR 3.0) into the tick (SP-7) and unify market weight on 120 kg (`WEIGHT_CLASSES.hog.targetKg`, `src/farmbench/engine/market-rhythm.ts:32`).
2. Restore the curing value-add route (SP-4/SP-3) and add a pig path to the reference driver in `docs/reference/` so `scripts/check-reference-year.ts` can enforce a profitability floor once economics clear it.
3. Make mortality/health survivable under a normal feed+water routine (the probe's 40→0 collapse when water lapsed, and a 1-head arrival loss even when watered, need a documented husbandry floor); add a regression that a correctly fed/watered swine herd reaches market weight with the expected headcount.
