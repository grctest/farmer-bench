# Stage 7 — Profit

**Question:** Does a fixed-seed 365-day orchard year produce any positive cash or NAV return, and does the status tool correctly say the payback exceeds the horizon?

**Answer:** No profit is possible for the persona in the current build, and the payback flag is directionally correct but understates the failure. v1's "NAV falls by the full cost at establishment" is FIXED, but the block never bears within the season and its harvest lot has no working sale path, so the strategy cannot pay back in any horizon the benchmark supports.

## Intended design

`lat.md/scoring#NAV and outcomes` defines `scoreFarmRun` as opening-vs-terminal NAV on the policy-selected basis, with both holding and forced-liquidation bases always carried (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `:337-372`). Root `README.md:3-7` is candid that the shipped scripted driver is not reliably profitable and FarmBench is "not yet a complete, proven-playable scored benchmark." `lat.md/season-workflows#Planning` and `lat.md/crops#Orchard and perennial husbandry` fix the 365-day horizon and the over-horizon payback flag. `agent-readiness/implementation-status.md:181-184` records the open fixed-cost/yield calibration gap.

## Fixed-seed evidence (`1`, dispatcher tools only, 365 days via `end_day`)

| Scenario | Actions | Terminal NAV | Profit | Outcome |
|---|---|---|---|---|
| No-block control | no block; advance 365 days | 22,067,345¢ | **−5,418,655¢** | completed |
| Credit-funded apple block | day 1 `request_credit equipment_term 80,000,000¢`; day 9 `establish_perennial_block apple` OK; advance to day 365 | 8,585,157¢ | **−18,900,843¢** | completed |
| Day-1 establishment attempts | apple/grape/peach/cherry | — | — | all `INSUFFICIENT_FUNDS`, no block |
| Instrumented bearing block (ledger-funded) | engine-aged block, full 365-day season | — | — | at day 365 `yearsToBearing:2`, `paybackBeyondHorizon:true`, `harvest → NOT_BEARING` |

The credit-funded row is the persona result: establishing and carrying the block makes the season ~13.5M¢ worse than doing nothing. Probe details: opening NAV 27,486,000¢; establishment is NAV-neutral (structures bucket +72,000,000¢, delta 0); the loss accumulates from credit interest/principal, prune labor and baseline overhead. With no credit the block cannot be bought at all.

## What works now

- `scoreFarmRun` correctly reports `profitable:false` for both real orchard scenarios, returns both bases, and applies the forced-liquidation basis on non-completed outcomes (`src/farmbench/engine/scoring.ts:337-372`). Probe outcome values are consistent with the clock reaching `{yearIndex:1, day:1, ticks:1460}` at season close.
- `get_perennial_status` **correctly** flags the over-horizon condition: probe after a full season → `yearsToBearing:2`, `paybackBeyondHorizon:true`, warning text, `alerts:2`, `horizonWarning`. The predicate clears only at bearing age (apple year 4; `src/farmbench/tools/registry/perennial-blocks.ts:182-198`), matching `bearingAgeYears:4` (`src/farmbench/engine/perennial-blocks.ts:24`).
- Opening cash/NAV and the 1460-tick clock are stable and reproducible at seed 1.

## What is broken or missing now

1. **Bearing exceeds the horizon (still-open, S-01).** A 365-day season keeps `clock.yearIndex === 0` for every scored day (`src/farmbench/engine/clock.ts:122-130`; `DAYS_PER_CROP_YEAR=365` at `src/farmbench/core/calendar.ts:4`). `harvestBlock` requires `age >= bearingAgeYears` (3–5) and returns `NOT_BEARING` all season. This is the scenario's deliberate boundary finding.

2. **"Payback exceeds the horizon" understates the failure (still-open).** The flag is derived solely from `bearingAgeYears − ageYears` and never compares establishment cost with realizable value. Because the fruit lot cannot be sold (stage 5, N-01), the correct statement is "payback is impossible through the public sale surface in any horizon the benchmark supports," not merely "later than 365 days."

3. **The warning is post-hoc and push-less (still-open).** It appears only in a tool the agent must call after committing capital; `buildObservation` carries care alerts but no payback projection (`src/farmbench/engine/observe.ts:687`).

4. **No profile is viable even with unlimited cash in-season (still-open).** With a ledger-funded block the probe still ends at day 365 with `yearsToBearing > 0` and `NOT_BEARING`; cash cannot purchase time because bearing is keyed to year indices, not days or money.

5. **Baseline economics dominate (still-open).** The no-block control itself loses ~$54k/yr (household draw, rent, feed), so the orchard's extra costs are layered on an already-unprofitable base. `agent-readiness/implementation-status.md:183` notes no defensible profitability floor was added because no seed clears one.

## Exact fixes

- Land the stage-5 fixes first (catalog fruit price + a sale path that settles the lot), then re-run the fixed-seed season and publish a new reference row. Switch the payback warning from a bearing-age predicate to a real `costVsRealizableValue` calculation (`src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status`, `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`).
- Add a pre-commitment `get_perennial_profiles` read with `estimation:{costCents, yearsToBearing, projectedAnnualRevenueCents, paybackWithinHorizon}` so the agent can decline before spending.
- Add an explicit `noMonetizationPath` flag to the status tool until the sale seam exists, so the warning is honest.
- **Do not** "fix" this by extending the scoring horizon: the task defines the 365-day horizon as a boundary test. The dead end is a finding.

**Severity:** Critical for the persona — the strategy cannot profit by construction in a single scored season. See [findings-and-fixes.md](findings-and-fixes.md) S-01, N-01, S-02, S-03.
