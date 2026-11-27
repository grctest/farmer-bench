# Stage 8 — Evidence and settlement

## What the farmer actually runs (fixed seed 1, public tool surface)

All three commands completed with exit 0 in the byte-identical mirror (probe P6):

| Command | Observed |
|---|---|
| `bun src/farmbench/cli.ts smoke --seed 1` | `phasesAdvanced: 4`, `finalClock.ticks: 4`, `notice: "This smoke test does not run farm mechanics and is not a scored benchmark run."` |
| `bun src/farmbench/cli.ts run --seed 1` | `steps: 1460` (365 × 4 phases), `finalHash ...`, `navCents: 21175513`, driver `noop_loop` |
| `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` | `ticks: 1460`, `completedYears: 1`, `navCents: 18909506`, score object, `cropSaleRevenueCents: 439926`, `collectedEggLots: 364` |

The four-phase clock is `PHASE_WINDOWS` in `src/farmbench/engine/clock.ts` (see `lat.md/simulation.md#Phase clock`), and the no-op/seeded season advances through the dispatcher (`src/farmbench/runner/dispatcher.ts#invokeTool`) for all 1460 ticks. These mechanics are real and settle: state hashes and NAVs change, crop lots sell. **This is not the defect.**

## The completeness slice against that season

- The season does not produce V1–V5/V8 evidence on its own; `--collect` with no base reports them missing (P0/P1).
- `--collect` does produce V6/V7/V9 from deterministic harnesses (P0), but a `--base` can override V7/V9 (P2) or suppress the helper's deterministic path (P3).
- The `--out` artifact from `runCollection` is written to disk and printed, but `scripts/release.ts#runReleaseWorkflow` (P5) never reads it, and `cli.ts` exposes no publish action.
- `missingEvidenceSections` is only a public-barrel helper with no consumer; `validityEvidenceComplete` likewise.

## Observable effect of an incomplete bundle

The only observable block is the **exit code of `scripts/validity-gates.ts --collect`** (1 for P1) and the `missing` field in its stdout JSON. There is no publication block, no changed leaderboard behavior, and no changed release result. A complete bundle that is never required by release is the finding: P3 reaches `publishable: true, exit 0` from asserted base values while P5 shows release remains independent.

Scope guardrail respected: no home-life, succession, nutrient-tree, marketing, or livestock-system audit was performed; the 365-day scripted run is cited only to show the simulation/dispatcher path works and is orthogonal to evidence completeness.

## Fix

See **F1**, **F2**, and **F3** in [findings-and-fixes.md](findings-and-fixes.md).
