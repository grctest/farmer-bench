# Stage 7 — Profit (v4)

## Intended behavior

`prompts/28-planting-window-farmer.md` §3.7 asks whether a fixed-seed 365-day year rewards on-time planting and punishes late planting through yield and coverage, or whether timing is cosmetic.

## Current state

**PARTIAL at benchmark level (source/artifact-verified, runtime not re-probed).** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`); `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Seed 1 improved from v3's −$56,345.94 to −478,835¢ but remains unprofitable; seeds 2–3 are profitable.

**Timing is not cosmetic:** the legacy date slope is priced at settlement (`src/farmbench/engine/crop-completion.ts:500-518`), calibrated crusting/replant/soil-temp/flowering-heat helpers now have live callers (stages 2/4/6), so on-time versus late planting changes yield in the current tree. **Residual (PW-10):** no timing-optimized driver baseline exists to quantify the on-time advantage under the rebalanced economics, and the PW-02/PW-04 gaps mean an agent cannot reliably choose the optimal day or have its booked day honoured.

## Fix

Publish a timing-optimized three-seed baseline after external calibration, together with the PW-02 calendar exposure and PW-04 intended-day fix. Do not fabricate a timing bonus.

## Verdict

The benchmark is profitable only on seeds 2–3 (seed 1 unprofitable) and timing is physically live; the agent still lacks the calendar needed to exploit it.
