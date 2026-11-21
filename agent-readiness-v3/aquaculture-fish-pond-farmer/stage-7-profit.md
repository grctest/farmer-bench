# Stage 7 — Profit

## Intended behavior

`README.md` states plainly that the shipped scripted driver is not reliably profitable across fixed seeds and that FarmBench is not yet a proven-playable scored benchmark. `lat.md/scoring.md#NAV and outcomes` defines `scoreFarmRun` with holding and forced-liquidation bases; `lat.md/validity-evidence.md#Baselines` says the reference 365-day result is reproducibility evidence, not a profitability guarantee, and that no profitability floor is enforced. `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` says fish-pond tools were added but fish price/catalog data remains open by design/external data. The persona goal is a positive 365-day result after build and fingerling costs.

## What works now

- The full loop can be driven through `invokeTool` and scored without harness faults. Probe sequence: `build_fish_pond` -> `stock_fish_pond` (100) -> 120 nights of optional `manage_fish_pond` care -> day-121 `get_fish_pond_status` (harvest-ready) -> day-125 `harvest_fish_pond` -> `sell_fish` -> advance to day 365 -> `scoreFarmRun`.
- Build is NAV-neutral (F3 FIXED): capital 400,000¢ moves cash to the structure at full resale (`src/farmbench/engine/animal-enterprises.ts:402-428`; `src/farmbench/engine/scoring.ts:173-178`). This removes the v1/v2 immediate $2,000/acre holding penalty.
- The enterprise is now additive and deterministic: `advanceAquacultureNight` is a canonical tick system (`src/farmbench/engine/systems.ts:97-107,129`; `src/farmbench/engine/tick.ts:26`) and pond-free runs stay byte-identical.
- Care has a measurable, seeded effect on survival and harvest quantity (probe: 77 lb cared vs 60 lb uncared), so the agent has a real decision, even though it cannot change the sign of the result.

## Fresh fixed-seed result (seed '1')

| Run | Profit (¢) | Terminal NAV (¢) | Harvest | Sale revenue (¢) |
|---|---|---|---|---|
| Pond, cared every 3 days through grow-out | **-5,443,837** | 21,142,163 | 77 lb | 13,860 |
| Pond, no care | -5,446,897 | 21,139,103 | 60 lb | 10,800 |
| No-op control (same seed) | -5,408,987 | -- | -- | -- |

Pond-specific deltas versus no-op: -34,850¢ (cared) and -37,910¢ (uncared). Both are negative, so the pond cannot carry the farm's fixed household/obligation drain.

## What is broken or missing now

- **Negative unit economics are decisive.** Per fingerling: cost 300¢ (`FINGERLING_COST_CENTS = 200` + `FISH_FEED_CENTS_PER_FINGERLING = 100`, `src/farmbench/engine/animal-enterprises.ts:27-28`) vs best-case revenue 1.5 lb x 180¢ = 270¢ (`FISH_LB_PER_FINGERLING`, `FISH_CENTS_PER_LB` at `:30-31`). Gross margin -30¢/fish. Even at 100% survival, every additional fingerling lowers NAV. (F1, Critical, still-open)
- **Perverse incentive:** care raises survival (and therefore pounds sold) but each extra pound loses another 18¢, so diligence only reduces the loss relative to neglect; it can never make the enterprise profitable. Probe: care improves the result by just 3,060¢, far short of the 30,000¢ stocking cost. (F1 + N6)
- **No profitable pond-only reference exists.** There is an `aquaculture_year` lifecycle driver (`src/farmbench/runner/lifecycle-drivers.ts:156-162,680-687`) but it only polls `get_enterprise_status` (no pond data) and publishes no baseline. No `scripted_fish_year`, no `docs/reference` fish artifact, no profitability gate. (F8 + N9)
- Fixed-cost/yield calibration is a known open item outside this audit's locally implementable scope (`lat.md/agent-readiness.md#Final remediation pass (current implemented state)`, `lat.md/validity-evidence.md#Baselines`): even after repricing, a single 1-acre pond may not absorb ~$54k/year of overhead, so a product decision is needed on whether the persona is a side enterprise or a standalone strategy. (F8)
- Price/cost constants are not catalog-backed, so any future repricing will not flow through catalog hashing or comparability checks (`src/farmbench/catalog/provisional.ts`, `src/farmbench/catalog/source-register.ts` have no fish rows). (F7)
- Scoring has no dedicated pond bucket: the structure contributes only through `state.structures` resale (`src/farmbench/engine/scoring.ts:173-178`) and harvested fish only through `lot.valueCents` (`:164-167`). Growing, unharvested fish have no NAV mark, so the grow-out value is invisible until harvest. This is consistent with other extended enterprises. (Advisory)

## Exact fixes

1. Reprice and make the margin positive (F1): raise `FISH_CENTS_PER_LB` to 210-240 or reduce stocking/feed cost in `src/farmbench/engine/animal-enterprises.ts:27-31`; export `pondGrossMarginCentsPerFingerling()` and assert `> 0` in `tests/unit/engine/crop-animal-expansion.test.ts`.
2. Move all fish price/cost/yield constants into a catalog table plus `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` rows (F7), so a price change is hashed and auditable.
3. Add a deterministic `scripted_fish_year` driver beside `runScriptedFarmYear` (`src/farmbench/runner/scripted.ts`), publish a fixed-seed baseline, and add a `check-fish-year` gate once margins are positive (F8).
4. Decide and document whether a pond-only farm must clear fixed overhead. If yes, scale pond revenue/capacity or offer a lower-overhead scenario; if no, scope this persona as a bounded side-enterprise and drop the profitability readiness gate.
5. Change the `aquaculture_year` driver to call `get_fish_pond_status` and assert pond state in its result (N9), so the "coverage probe" actually exercises the enterprise.
6. Add an integration test at fixed seed asserting `scoreFarmRun(...).profitCents > 0` after a build -> stock -> care -> harvest -> sell cycle, and a regression asserting that care-driven grade changes reach `sellFish` revenue.
