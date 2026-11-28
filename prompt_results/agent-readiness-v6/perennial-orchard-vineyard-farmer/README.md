# Perennial orchard/vineyard farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were committed at `265dcc16` (2026-11-27 21:12); every claimed gap below was re-verified by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: All eight block tools are registered once; establishment, wrap-around care, advisory yield recording, harvest, graded fruit sale and salvage exit reach real handlers with state-derived gates. A one-year-bearing `strawberry` profile provides a real in-window monetization path, but the four profiles named in the prompt (apple/grape/peach/cherry) still cannot bear inside 365 days — disclosed via `noMonetizationPath`/`paybackBeyondHorizon` and **F17-01 (High)**, a product boundary proven by source arithmetic, not a runtime defect.

Economic viability: **Not verifiable from source alone.** Bearing-age impossibility for apple/grape/peach/cherry is source-derived arithmetic; no fixed-seed 365-day profitable orchard run was measured and no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Perennial block establishment, care, yield recording, harvest, fruit sale and exit within one season. Annual agronomy, livestock and marketing depth are out of scope except where a block interacts.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Establishment | Fully functional by source | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 | Annual care | Fully functional by source | [stage-3-annual-care.md](stage-3-annual-care.md) |
| 4 | Yield path | Fully functional by source | [stage-4-yield-path.md](stage-4-yield-path.md) |
| 5 | Monetization | Partially functional | [stage-5-monetization.md](stage-5-monetization.md) |
| 6 | Exit | Fully functional by source | [stage-6-exit.md](stage-6-exit.md) |
| 7 | Profit and boundary | Not verifiable (impossibility proven for four profiles) | [stage-7-profit-and-boundary.md](stage-7-profit-and-boundary.md) |

## Top open issues

1. F17-01 (**High**) — apple (4), grape (3), peach (3) and cherry (5) `bearingAgeYears` exceed the one-year horizon; `harvestBlock` rejects `age < bearingAgeYears` (`perennial-blocks.ts:477`), maximum in-run age is 1, so no saleable fruit lot or realized harvest is possible for those blocks. Strawberry (1 year) is the disclosed in-window alternative.

## Now-fixed / re-verified fixed items

- **F17-02 — FIXED (re-verified).** `PerennialYieldRecord.advisory` gates the biennial mean: `recordBlockYield` marks caller observations advisory (perennial-blocks.ts:454), the tool passes `advisory=true` (registry:382-397), and `perennialBlockFactor` filters `entry.advisory !== true` (line 729).
- **NEW — FIXED this re-run window (commit `d65e9624`, source-verified).** `record_block_yield` now rejects non-finite or out-of-range `yieldScore` with `PRECONDITION_FAILED` at `src/farmbench/tools/registry/perennial-blocks.ts:387-397`; the previously-unbounded caller score can no longer enter the advisory yield record. This hardens F17-02's validity boundary; it does not change bearing ages or resolve F17-01.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
