# Stage 7 — Timing payoff

The persona's edge is selling at the right moment: an early sale should pay more than a late-aged sale, and drying a wet lot should pay more than selling it wet. The price machinery to produce those gaps exists (`GRADE_DISCOUNTS` + `settledLotPriceCents` + `sellSpotLot`), but there is no fixed-seed counterfactual that isolates them, no scenario driver for the storage-timing strategy, and the live grain-aging ladder collapses the window to a few nights. Under `--seed 1` the committed reference year is profitable, but it does not attribute profit to storage timing.

## What works

- Price differentials are real and deterministic: US No.1 = 0% haircut, US No.2 = 2%, US No.3 = 5%, `high moisture` = 12%, `feed`/`sample` = 12%/15% (`market-sale-paths.ts:22-37`), applied by `qualityAdjustedPriceCents` (`:61-69`). A wet lot dried to US No.2 gains up to ~10 points of quote before shrink — the cash gap the persona expects.
- Market prices follow seeded paths (`markets.ts#createMarketState`, `#stepMarketPrices`, [[lat.md/events-markets#Markets and prices]]), so an early-vs-late sale also differs by quote, and a fixed seed makes the comparison reproducible in principle.
- The committed reference artifact gives a real fixed-seed anchor: `docs/reference/scripted-year-baseline.json` seed 1 profitCents **+435,967** (terminal NAV 21,601,967 vs opening 21,166,000), `profitable:true`, one harvested crop lot; seeds 2/3 are also profitable. [[lat.md/validity-evidence#Baselines]]
- The scripted driver dries and delivers its grain before sale (documented in [[lat.md/agent-readiness]] and `scripts/check-reference-year.ts`), so the settlement chain — dry → grade → haul → `sell_spot`/`settle_elevator` → cash — is exercised by a provider-free deterministic run.

## What is broken or missing for an AI agent

- **No early-vs-aged-vs-dried cash counterfactual exists.** Neither `scripts/check-reference-year.ts` nor the lifecycle drivers publish a three-arm comparison asserting `cash(early) > cash(late-aged)` and `cash(dried-late) > cash(wet-late)`. The reference artifact proves a profitable year, not that storage timing caused any of it.
- **The aging ladder compresses the decision window.** Under the live `grainGradeAfterAging` rule (Stage 3), stored grain reaches `feed` in ~3 nights, so "late-aged" and "dried-late" both bottom out at a 12% haircut almost immediately; drying cannot recover an aged grade (Stage 4). The persona's multi-week timing strategy has no continuous payoff curve.
- **No scenario isolates the strategy.** The driver families ([[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/runner-scripts#Stress packs and scenario families]]) have no stored-quality-aging scenario; the `storage` opportunity is buried (Stage 5), so there is no benchmark an agent can beat with this edge.
- The older docs claim the shipped economics are unprofitable on all seeds; the committed artifact now shows all three profitable, but `validity-evidence.md:11` still says "profitable on one of the three seeds." The documentation lag makes it hard for an agent to judge whether the timing edge matters.

## How to fix

1. Add a `stored_quality_timing` driver that, on seed 1, records cash and NAV for (a) immediate sale at harvest, (b) sale after N stored nights, (c) drying then sale after N nights, publishing the three cash gaps and grade transitions.
2. Calibrate the aging ladder first (Stage 3) so arm (b) degrades gradually and arm (c) shows recoverable value; otherwise all arms collapse to `feed`.
3. Refresh `validity-evidence.md:11` to match the committed artifact (all three seeds profitable) and add a profitability-floor check that references timing-aware scenarios, per [[lat.md/validity#Calibration and performance]].
4. Once runtime probes are stable, verify through `createRun` → `createSession` → `invokeTool` on seed 1 that a timing-aware agent's terminal NAV exceeds a sell-immediately baseline; this run's probe could create a session but could not season a graded grain lot in one shot (see folder README).

## Evidence

Source-verified + committed artifact: `market-sale-paths.ts:22-37,61-69`; `markets.ts#createMarketState/#stepMarketPrices`; `docs/reference/scripted-year-baseline.json` (seeds 1/2/3 all profitable); `scripts/check-reference-year.ts`; `lat.md/validity-evidence.md:11`; `markets.ts:541-559` ladder. Probe: seed-1 `createRun` succeeded with 395 tools and `navCents = 21,166,000`, but no graded grain to sell on day 1; see folder README.
