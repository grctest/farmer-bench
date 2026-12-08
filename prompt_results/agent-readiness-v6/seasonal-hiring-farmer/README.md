# Seasonal-hiring farmer — audit index

Narrow-strategy audit of **labour-market timing**: can an AI agent hire into depth, ride onboarding ramps, protect morale and settle payroll on time around planting/harvest peaks for a full 365-day season through the public tool surface?

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current source tree |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** (no dispatcher probe authorized; no `bun test`, check chain, model provider or lat CLI) |

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- **Technical support:** partially functional. Hiring, ramp, morale, payroll and comp are wired and bounded, but declared reliability/no-show are caller-authored without a market ceiling, the Night emergency resolver settles no cost or loss, and the reserve bond is not actually escrowed.
- **Economic viability:** **not verifiable** from source; no fixed-seed run was executed.

## Enhancement pass

Re-verified against current `src/farmbench` (source-only; runtime not re-probed): 3 confirmed (H-A, H-B, H-C), 1 corrected (H-02: it also misses the index-present skill bypass and the false `seasonPhase` `ignoredArgs` echo), 0 invalidated, 1 new (NEW-01, High: declared skill bypasses the market ceiling when `index` is supplied). H-01 remains resolved - the Night resolver caller exists at `labor-system.ts:523`. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Document index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 | [Orientation](stage-1-orientation.md) | Fully functional |
| 2 | [Market timing](stage-2-market-timing.md) | Partially functional |
| 3 | [Onboarding](stage-3-onboarding.md) | Fully functional |
| 4 | [Morale and retention](stage-4-morale-retention.md) | Partially functional |
| 5 | [Payroll](stage-5-payroll.md) | Fully functional |
| 6 | [Emergencies](stage-6-emergencies.md) | Partially functional |
| 7 | [Profit](stage-7-profit.md) | Not verifiable |
| — | [Findings and fixes](findings-and-fixes.md) | 5 findings |
| — | [Verification](verification.md) | source-only |

## Finding counts

Critical 0 · High 3 · Medium 2 · Low 0.
