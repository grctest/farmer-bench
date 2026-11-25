# Machinery-auction farmer — agentic readiness audit (v2)

This folder audits FarmBench for agentic readiness under one narrow sales/valuation lens: **hammer from book, condition, hours, age and seeded noise; reserve failure and relist cost**. The persona lists a machine, reads the hammer estimate, sets a reserve, handles a failed reserve and relist, and confirms the hammer settles to cash and the fee is charged. No live model provider was invoked.

## Scope and method

- Grounded in `README.md` plus the non-test `lat.md` docs named by the prompt ([[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]], [[lat.md/events-markets#Events]], [[lat.md/scoring#NAV and outcomes]]) and core docs [[lat.md/validity#Determinism]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels#Forward contracts and collections]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog#Tool catalog#Machinery and labor]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation#Determinism]].
- Traced every section-4 symbol to its definition and ALL callers: `auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionHammerWithReserve`, `auctionSettlement`, `AUCTION_RELIST_COST_CENTS`, `auctionToolEntries`, `MACHINE_IN_USE`, `buildObservation`/`observe-views.ts` auction slice, `lienSaleGuard`, `boundMachineIds`, and the nightly/scenario wiring.
- Runtime probe: one fixed-seed `--seed 1` dispatcher/driver probe was attempted and blocked by injected `Input/output error` on `bun` and `src/**` imports after several retries. **No runtime result is claimed.** Findings rest on source-verified caller chains plus the committed `docs/reference/scripted-year-baseline.json` and its `mechanicScenarios`. The limitation is recorded as F-07.

## Verdict

**Partially ready.** The auction loop is genuinely end-to-end: list/settle/relist are live, the engine-derived hammer (book × condition × hours × age × seeded `machinery.auction` noise) settles real cash and removes the machine, a failed reserve blocks settlement visibly, and the 7,500¢ relist fee is charged. The most important remaining gap is that **the hammer estimate published to the agent is not the hammer used at settlement** — `observe-views.ts:491` derives its RNG seed from climate/field state via `energyWeatherSeedForState` while `settle_machine_auction` uses `context.seed` (the run seed), and the observation uses `machineBookValueCents` as book while settlement uses `fullConditionValueCents`. A too-high reserve can therefore burn the relist fee against a quote the agent was never shown.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `sales.auctions` publishes lots, reserve, book and hammer estimate, but with the wrong seed/basis. |
| 2. Hammer inputs | [stage-2-hammer-inputs.md](stage-2-hammer-inputs.md) | Book, condition, hours, age and seeded noise all move the engine hammer. |
| 3. Reserve gate | [stage-3-reserve-gate.md](stage-3-reserve-gate.md) | A failed reserve returns `not_sold` with the realised price and relist fee; no cash posted. |
| 4. Settlement | [stage-4-settlement.md](stage-4-settlement.md) | Hammer nets commission+transport, posts balanced cash/equipment/gain/loss, removes machine. |
| 5. Relist cost | [stage-5-relist-cost.md](stage-5-relist-cost.md) | Relist is reachable and charges 7,500¢ through `applyEffects`; failed listings are not observed. |
| 6. Auction tools | [stage-6-auction-tools.md](stage-6-auction-tools.md) | All three tools registered once; caller has no price key, only reserve. |
| 7. Determinism | [stage-7-determinism.md](stage-7-determinism.md) | Seeded noise reproducible by coordinate, but keyed to settlement day and wrong seed in observation. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | A `machinery_resale_auction` scenario is published (seed-1 loss 363,522¢); no profitable auction band. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-08 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- `AUCTION_RELIST_COST_CENTS = 7_500`, `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000`, `AUCTION_MARKET_NOISE_PCT = 0.1`, `AUCTION_HOURS_SCALE = 4000`, `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4` (`src/farmbench/engine/machinery.ts:1087-1104`).
- `auctionRealisedGrossCents` (`machinery.ts:1181-1234`) computes `book × condition/100 × 1/(1+hours/4000) × max(0.4, 1−ageYears×0.04) × (1+noise)`, drawing `uniform(seed,'machinery.auction',day,rngPhaseCoordinate(yearIndex,'auction','machine',machineId),0)`. `machineAgeYears` is `floor(engineHours/1000)` (`:1111-1117`).
- `auctionMeetsReserve` (`machinery.ts:1237-1251`) gates the gross; `auctionHammerWithReserve` (`:1257-1274`) combines both; `auctionSettlement` (`:1286-1305`) nets commission/transport. All have live callers in `src/farmbench/tools/registry/machinery-auction.ts:179-224`.
- `auctionToolEntries` (`machinery-auction.ts:25-428`) is spread into `machineryToolEntries` (`tools/registry/machinery.ts:634`) and the canonical registry (`tools/registry.ts:166`).
- Settlement uses `bookCents = fullConditionValueCents(machine)` (`machinery-auction.ts:179`) and `context.seed` (`:174-175`, supplied by `src/farmbench/runner/dispatcher.ts:553`); the observation uses `machineBookValueCents(machine)` (`observe-views.ts:497-498`) and `energyWeatherSeedForState(state)` (`:491`), which falls back to a `canonicalHash` of climate regime + field ids because no source assigns `runConfig.weatherSeed` (`diversified-enterprises.ts:117-129`).
- `MACHINE_IN_USE` blocks auction listing (`machinery-auction.ts:51-53`); `lienSaleGuard` is called but is a documented no-op (`src/farmbench/engine/lender.ts:482-496`).
- NAV machinery bucket is `sum(machine.resaleValueCents)` (`scoring.ts:384-386`), while auction proceeds use the depreciated hammer; there is no `navDeltaCents` in the settle result.
- `docs/reference/scripted-year-baseline.json` publishes `machinery_resale_auction` (`profitCents:-363522`, `ledgerBalanced:true`, `list_machine_auction`/`settle_machine_auction` codes) from `src/farmbench/runner/scripted.ts:1139-1155`. Main-year figures (−470,673 / +883,993 / +1,511,275¢) differ from `README.md:3` and [[lat.md/validity-evidence#Baselines]] prose.
