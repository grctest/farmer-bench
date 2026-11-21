# Stage 7 — Profit

Does a fixed-seed 365-day year reward well-timed releases and punish mistimed ones, or are beneficials cosmetic?

## Intended behavior

`lat.md/crops.md#Yield and harvest` ties quality and pest factors to biological yield and graded inventory; `lat.md/scoring#NAV and outcomes` makes NAV the single source of truth. `README.md` is explicit that the shipped crop economics are partial and uncalibrated and that the reference year is not a profitability claim. The persona nonetheless needs the biological edge to show up as damage avoided and net cash retained.

## What works now

- Suppression is mechanically causal, not cosmetic: the day-30 seed-1 release raised in-window `pestQuality` from `0.590` to `0.754` and slightly raised `cumulativeQuality` (`0.4637` baseline → `0.4657` at day 30, `0.4667` at day 330). The ledger posting and cash debit are exact and settle into NAV (Stage 3).
- All three seeded full seasons completed 365 days without a crash or invariant failure; opening cash 10,000,000 cents, season-end cash ≈ 4.18M (no release) / ≈ 4.07M (release).

## What is broken or missing now

- **Releases are a pure NAV loss in the seed-1 year (Medium, still-open).** Measured terminal NAV: no release `20,754,682`; day-30 release `20,650,682`; day-330 release `20,650,682`. The delta is exactly the 104,000-cent purchase price in both cases — the quality gains produce no NAV benefit. `biologicalYieldPerAcre` remained `0` in all three runs even with catalog seed rate (1,340,000 units on 40 acres), so the quality channel cannot reach saleable yield. This is the same fixed-cost/yield calibration gap flagged in `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` and `README.md`, now observed specifically in the beneficials path.
- **Timing is not rewarded or punished.** Well-timed (day 30, inside the 25-day window) and late/mistimed (day 330) releases produced identical terminal NAV and cash. The day-330 release did raise late-season `cumulativeQuality` slightly more than the day-30 one, which is the opposite of a timing reward. There is no economic signal teaching the agent to match persistence to pest pressure.
- **No profitability floor or avoided-spray credit** exists for biological control (Stage 6), so the persona cannot beat the baseline through this tech tree on seed 1.

## Exact fixes

1. Fix the upstream yield driver first: make `yieldPotentialPerAcre` / `biologicalYieldPerAcre` non-zero for a catalog-seeded corn stand (inspect `createCropStand` in `src/farmbench/engine/phenology.ts` and `yieldPotential` in `src/farmbench/engine/yield.ts`), so `cumulativeQuality` changes from pest suppression can reach `harvestedYield` and `sell_spot` value. This is the external-calibration item; do not patch an arbitrary constant into the beneficials module.
2. Once yield is live, add a regression that compares fixed-seed seasons with and without a correctly timed release and asserts NAV rises above the purchase cost when scout pressure crosses the profile's action threshold; assert a mistimed release (after peak pressure or after harvest) nets at most zero. Place it with the other agent-readiness regression suites under `tests/unit/agent-readiness-*.test.ts`.
3. Surface the trade to the agent: report `avoidedSprayCents` and `estimatedYieldSaved` on `release_beneficials` result data (Stage 6 fix) so a rational persona can decide even before calibration lands.
