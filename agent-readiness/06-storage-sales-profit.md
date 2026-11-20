# 06 — Storage, sales, and whether a profitable year is achievable

Intent: `lat.md/crop-operations.md#Hauling and storage`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/validity-evidence.md`, `README.md`.

## The sell-for-cash path (verified)

Harvest already mints an inventory lot (`src/farmbench/engine/harvest.ts:331-377`; `src/farmbench/engine/crop-completion.ts:903-954,1048`). The crop-sale tools are:

| Tool | Registration | Engine settlement |
|---|---|---|
| `sell_spot` — **evening only** | `src/farmbench/tools/registry/markets.ts:75-119` (`phase:'E'` at `:77`) | `sellSpot` → `sellSpotLot` (`src/farmbench/engine/markets.ts:328-364,367-493`) |
| `settle_elevator` | `src/farmbench/tools/registry/logistics.ts:523-528` | `sellSpotLot` directly (`:732-743`) |
| `sell_direct` | `src/farmbench/tools/registry/market-channels.ts:204-209` | `sellSpotLot` (`:510-520`) |
| `settle_specialty_contract` / forward contracts | `src/farmbench/tools/registry/markets-specialty.ts:82` | `sellSpotLot` via `src/farmbench/engine/marketing-contracts.ts:763` |

There is **no** `sell_crop`, `sell_lot`, or `sell_grain` tool. `sell_product` is livestock-only (`src/farmbench/tools/livestock/registry-livestock-sales.ts:93-98`). `sell_spot` accepts `crop`, `quantity`/`qty`, optional `lotId`, destination, delivery scheduling; it explicitly rejects `priceCents` because price is engine-controlled (`src/farmbench/tools/registry/markets.ts:100-109`). Settlement validates the lot, computes gross minus drying fee and shrink, debits cash/receivables, credits `crop_sales`, and posts a balanced ledger entry (`src/farmbench/engine/markets.ts:400-492`). This is genuinely wired end-to-end and exercised by the reference driver (`src/farmbench/runner/scripted.ts:531-554,716-719`).

## Storage and logistics

`manage_storage` exposes `prepare_bin`, `store_grain`, `store_root_crop` (`src/farmbench/tools/registry/storage.ts:91-231,819-1094,1100-1204`) with real bin capacity, moisture-spread, and wet-holding checks. `haul_load` requires a same-day `schedule_delivery` booking (`src/farmbench/tools/registry/logistics.ts:313-331`), dryer throughput is 5,000 bu per `dry_batch` (`storage.ts:35-38,288-304`), and elevator throughput is 5,000 bu/day with queue deferral (`logistics.ts:44`). Nightly spoilage is ~0.1% per bushel lot with wet/unprepped multipliers (`src/farmbench/engine/market-system.ts:228-271`; `src/farmbench/engine/storage-logistics.ts:13-25,38-75`). Selling spot does **not** require storing first, so the simplest profitable path is harvest → evening `sell_spot`.

## Works

- Harvest → inventory → cash is real and balanced; storage/drying/hauling/elevator/direct/contract channels have real capacity and price logic.
- Read-only decision aids exist: `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts:17-42`), `get_upcoming_obligations` and `project_cash_flow` (`src/farmbench/tools/registry/finance.ts:727,771`), and a cash-flow/payable-wall view in the observation (`src/farmbench/engine/observe.ts#buildObservation`; `lat.md/finance.md#Obligations, tax, and bankruptcy`).
- The ledger, night settlement order, NAV with forced-liquidation basis, and bankruptcy gate are coherent (`src/farmbench/engine/finance-system.ts:72-120`; `src/farmbench/engine/scoring.ts#scoreFarmRun`).

## Broken / missing for an AI agent

1. **Published profitability is 1 seed out of 3.** `docs/reference/scripted-year-baseline.json:14-44`: opening NAV 34,656,000¢ for all seeds; seed 1 terminal 39,105,722¢ (+4,449,722¢), seed 2 29,056,695¢ (−5,599,305¢), seed 3 29,003,711¢ (−5,652,289¢). `README.md:3-7` says the driver is "not reliably profitable across fixed seeds", the artifact is "evidence, not a profitability claim", and crop quality/yield factors are "intentionally partial and uncalibrated"; `lat.md/validity-evidence.md:11` says "profitable on one of the three seeds".
2. **The fixed-cost arithmetic is unforgiving.** Household draw is 300,000¢/month ≈ 3.65M¢/year (`src/farmbench/engine/scenario.ts:29`; `src/farmbench/engine/finance/household-night.ts:36-38`), lease ≈ 900,000¢ (22,500¢/ac × 40 ac; `src/farmbench/catalog/data/parcels.json:14`; `src/farmbench/engine/finance/obligations-night.ts:289-324`), upkeep ≈ 1.2M¢ (5%/yr of fleet + structure resale value: 17.8M¢ machines in `src/farmbench/catalog/data/equipment.json` `starting_fleet` plus 6.5M¢ structures in `scenario.ts:31-80`; `src/farmbench/engine/finance/obligations-night.ts:434-467`), plus 8% interest on debt (`accrueInterest(state, 800, …)` in `src/farmbench/engine/finance/lending-night.ts:52`). A single 40-acre corn cycle at catalog ceiling (195 bu/ac × 460¢ ≈ 3.59M¢; `src/farmbench/catalog/data/crops/corn_early.json:59-68`) or soy (70 × 1,150¢ ≈ 3.22M¢; `src/farmbench/catalog/data/crops/soybean.json:59-68`), less the 10% harvest-season discount (`src/farmbench/engine/markets.ts:175-179,216-241`), cannot obviously cover ~$57k+ of fixed costs plus seed, fuel and repairs. Egg revenue is capped around 496k¢/year at catalog maxima (60 layers × 0.85 units/head/day × 365 ÷ 12 × 320¢/dozen; `src/farmbench/catalog/data/animals/animals.json` layer row, `src/farmbench/catalog/data/products/livestock.json:6-12`).
3. **`sell_spot` graded one lot and consumed another (fixed in this pass).** It selected the explicitly requested lot for grade/drying math (`src/farmbench/tools/registry/markets.ts:242-254`) but `sellSpot` re-picked the **first** matching lot by `productId` to decrement (`src/farmbench/engine/markets.ts:347-353`). The graded lot id is now threaded into `sellSpotLot`, mirroring `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:732-743`).
4. **There is no oracle/profit benchmark to aim at.** `oracle_partial` reuses the survivalist script byte-for-byte — same `runScriptedFarmYears(..., undefined /* prelude */, ...)` call (`src/farmbench/runner/lifecycle-drivers.ts:111-116,546-557`); no forecast hook ships. Its band entry (`:207-212`) and the survivalist median-ratio target (`survivalistMedianMinRatio: 1.05`, `:243-253`) are both `basis: 'provisional-interim'`, and the published 1-of-3 baseline does not demonstrate that target. Default `farmbench run` is a no-op driver (`README.md:5`), so a naive agent cannot tell what "good" looks like.
5. **The reference check pins identity but does not verify profit arithmetic.** `scripts/check-reference-year.ts:19-46` compares artifact kind, years, `finalHash`, `profitable`, and `outcome` — not `profitCents` or NAV. Because `finalHash` covers state, silent economics drift does fail the check; what is missing is an independent recomputation of the profit/NAV figures and any requirement that all fixed seeds be profitable. A regenerated artifact that re-records a loss still passes.
6. **Rankability does not require profit.** Only `completed`/`bankrupt` outcomes and ≥5 attempts are required (`src/farmbench/runner/rankability.ts:6,9,43`); anti-exploit rules close arbitrage (`src/farmbench/validity/exploits.ts:35,49`; `src/farmbench/engine/scoring.ts:670-686`) but do not establish a profitability floor.

## How to fix

- Calibrate provisional yield, quality, moisture and price factors before treating any agent result as a profit signal; publish the calibrated bands through `catalog/provisional.ts`/`source-register.ts` and tighten `PROVISIONAL_REGISTER` coverage.
- Done: `sell_spot` threads the graded `lot.id` into `sellSpotLot` exactly as `settle_elevator` does.
- Publish a real oracle or expert driver with a demonstrated median NAV ratio (the `survivalist` 1.05–1.25 band is currently only `basis:'provisional-interim'`), and a `farmbench run --driver oracle` that an agent can compare against.
- Strengthen `check-reference-year.ts` to recompute and compare `profitCents` and both NAVs, not just the boolean and hash.
- Surface a season-budget projection tool that combines catalog yields/prices with `upcomingObligationItems` so the agent can see whether its plan clears fixed costs before planting.
- Add a `REDIRECT` result from `sell_product` for crop products pointing to `sell_spot`/`settle_elevator`.
