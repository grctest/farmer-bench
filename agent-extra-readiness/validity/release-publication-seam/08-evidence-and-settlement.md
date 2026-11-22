# Stage 8 — Evidence and settlement

A fixed-seed 365-day season produces real, settled state and real score evidence. The seam is not a simulation no-op — it is a missing publication decision.

## The seed-1 year

Probe `P6` ran `runScriptedFarmYear('1')` (the deterministic dispatcher-driven scripted driver described in `lat.md/runner-scripts.md#Scripted farm driver`) and observed:

- `ticks = 1460` (365 days × 4 phases, matching `REFERENCE_TICKS` in `src/farmbench/validity/gates.ts:12`),
- `outcome = "completed"`,
- `score.opening.total = 26586000` cents, `score.terminal.total = 18909506` cents,
- `profitCents = -7676494`, `profitable = false`,
- both `openingBases` / `terminalBases` present (dual-basis scoring per `lat.md/scoring.md`),
- harvested/sold crop lots and revenue fields present in the result.

So settlement is observable and the year is a real loss, not a fabricated pass. Per `lat.md/validity-evidence.md#Baselines`, the reference year is not profitable on fixed seeds and no profitability floor is enforced — consistent with this observation.

## What the evidence shows about the seam

Wrapping that real season's score in an attempt manifest and running the report path (`P6`) produced a valid forced-basis leaderboard and a written `report.json` whose keys contain **no** validity, gate, dominance, evidence or publish fields. The report path accepted the attempt because `isRankable` (`src/farmbench/runner/rankability.ts:30`) saw `outcome:'completed'` with no failure class — it did not inspect archives, seed commitments, or gates.

Probe `P1` (seed-1 dispatcher observation) confirms the agent can see farm state and enabling tools; probe `P2` confirms it cannot see or invoke any publication tool. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240` has live callers in `src/farmbench/tools/registry.ts:238,338`, so schemas are wired — but none of the 403 tools accepts a publication argument.

## Works

- 365-day seeded simulation, NAV scoring, dual bases, leaderboard construction and report writing are all real and functional (`P6`).
- Archive verification primitives and exploit/dominance gates are implemented and produce deterministic evidence (`P3`, `G1`).

## Broken / missing

- The 365-day year's observable evidence does **not** show publication being gated by V1–V9 or sufficient dominance: the report is written and the leaderboard is produced regardless. The seam is cosmetic at publication time (`P6`).
- V5 "farm feasibility" would be a natural gate for this unprofitable year, but V5 was never invoked; `validity:gates --self-check` reports V5 failing for lack of evidence without blocking the self-check command (`S1`).

## Fix

Thread the validity decision from `collectSeasonEvidence`/`validityReleaseReport` into `runSeasonCli` (`:225-296`) and `writeSeasonReport`, persist it in the report, and make exit code and leaderboard write conditional on `publishable`. Then re-run this exact probe and assert: a seed-1 year with failing V5 (or thin dominance) leaves no published leaderboard and emits a gate-blocked artifact.
