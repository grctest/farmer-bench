# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the per-cell burn-threshold guarantee holds, or is the mechanic cosmetic?

## Intended contract (docs)

`README.md:3-7` says the published 365-day result is evidence, not a profitability claim, and that crop quality/yield factors are partial and uncalibrated. `lat.md/design-decisions.md#Evidence over claims` (lines 37–41) says publication requires collected artifacts, not prose assertions. `lat.md/validity-evidence.md` and `lat.md/scoring.md` put evidence behind gates, but no gate covers spatial burn parity (out of this audit's scope except as an absence).

## What works

- The public CLI produces deterministic, reproducible 365-day seeds: standard `--seed 1` → 1460 steps, `navCents: 19359296`, hash `8a648f99…`; realism `--seed 1 --ruleset realism_v1 --cellM 10` → 1460 steps, `navCents: 10707059`, hash `f4f66a3b…`; scripted driver completes with one harvested/sold lot. All outputs in [`evidence/`](evidence/).
- The four-phase clock and tick order are intact: `lat.md/simulation.md#Phase clock`/`#Tick ordering`, `src/farmbench/engine/tick.ts#runTick`, with the grid tick inserted at the tail of the Agronomy slot (`agronomy.ts:1448`). Work orders commit on ZONE_COMPLETE; Night closes quality.

## What is broken or missing for an AI agent

- **No observable burn evidence in any 365-day run.** The realism CLI result contains only `seed`, `steps`, `finalHash`, `navCents` — no burn factor, qDay, spray damage or zone-quality field. `lastGridTickStats()` is test-only (stage 7), so the `qDayRollup` computation exists but is never surfaced as evidence.
- **The guarantee cannot be exercised through the tool surface in a seeded year.** Probe `[evidence/probe-apply.json](evidence/probe-apply.json)`: a tool-driven fertilization never commits (earlier run `INSUFFICIENT_INVENTORY`; final captured run `PHASE_NOT_ALLOWED` after input was ordered); any N change comes from scalar drift, not a burn-bearing application; `zoneSoilN` stays 95 and `applicationLogs: 0`.
- **What the tests prove is disconnected from what the season runs.** `tests/unit/engine/spatial-nutrients-spray-health.test.ts:104-131` asserts a 3× half-burn via `applyCropNutrientUptakeToCell`, but that helper has no production caller; the live grid uses `kernels.ts#nutrientCellTick` with a different trigger (stage 3). The season therefore exhibits the *opposite* of the documented guarantee: burns either do not fire (1.6–2.5×) or fire weaker (3×: 0.90 vs 0.60).
- **Per-cell state is not durable across ticks** (stage 5 grid-identity probe), so even a manually seeded burn would be overwritten before settlement.

Verdict: the per-cell burn-threshold mechanic is **cosmetic/advisory** in the shipped realism season — deterministic hashes exist, but no burn evidence reaches observation or settlement.

## Fix

1. Emit a per-run `spatialBurnEvidence` block from the Night close (`qDayByZone`, `nutrientQByZone`, max burn factor, spray damage) into the run result/observation and the archived snapshot; make the CLI realism result print it.
2. Add a fixed-seed metamorphic check: same seed, half-field 2× N pass via tools vs legacy whole-field 2× scalar pass — assert equal burn factor and equal NAV debit; gate the realism ruleset on it.
3. Complete stages 3–7 fixes (shared thresholds, zone→cell sync, grid persistence, coverage-weighted rollup, settlement wiring), then regenerate the reference realism run and record it as evidence rather than a prose claim.

## Evidence citations

`evidence/run-standard-seed1.txt`, `run-realism-seed1.txt`, `smoke-seed1.txt`, `probe-apply.json`, `probe-grid-identity.json`; `README.md:3-7`; `lat.md/design-decisions.md#Evidence over claims:37-41`; `src/farmbench/engine/agronomy.ts:1448`; `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats:166`.
