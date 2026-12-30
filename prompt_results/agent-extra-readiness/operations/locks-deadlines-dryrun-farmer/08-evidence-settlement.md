# 8. Evidence and settlement — does a fixed-seed year prove the protections hold?

**Question:** does a fixed-seed 365-day year produce observable evidence that the protections hold, or is it cosmetic?

**Verdict:** the protections are real at the operation level, but the committed year-scale evidence does not measure them. A full live 365-day dispatcher run was not executed (environment cost); the committed seed-1 `scripted-year-baseline.json` completes 365 days but contains no lock/deadline/dry-run counters, and `scripted.ts` never calls dry runs or intentionally failing calls.

## Documented contract

- `lat.md/season-workflows.md` / `lat.md/simulation.md` — 365 days, 4 phases per day, 1,460 ticks; scoring on net asset value.
- `lat.md/tools.md#Observations` — deadlines and lock metadata are agent-visible state.
- `lat.md/tool-domains.md#Dry run` — dry-run previews are the agent's safe plan validation.

## Source trace (live callers)

- Year driver: `runScriptedFarmYears` / `runSalesMechanicScenario` in `src/farmbench/runner/scripted.ts` (`invoke = ... invokeTool(session, name, args)` at lines 191-193, 967).
- The scripted driver references neither `dry_run` nor `lockedUntilPhase` / `phaseLocks` (grep over `scripted.ts` returns no hits), so it only exercises happy-path tool calls.
- The committed reference artifact `docs/reference/scripted-year-baseline.json` has `kind: "reference-year-baseline"`, `schemaVersion: 2`, `days: 365`, `ruleset: "standard"` (legacy) and per-seed `{outcome, openingNavCents, terminalNavCents, profitCents, profitable, harvestedCropLots, finalHash}`. No lock, deadline or dry-run counts.
- Season scoring: `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) uses only NAV; lock/dry-run behaviour never enters the score.

## Runtime evidence (`seed: "1"`)

From `probes/probe-settlement.seed1.out` (short fixed-seed loop: observe → dry-run hire → 3 failing calls → observe → end_phase → retry → real hire), run twice:

- Both runs produced the identical trace and final hash `12c21a712e375e3cbf003209763b4a872f63f1b1305a3b06cb5b8a854fd6682a` (`deterministic: true`, `firstTraceMatchesSecond: true`).
- Dry run never mutated state (`dryRunNeverMutated: true`).
- Lock/failed calls never mutated state (`lockDidNotMutateState: true`).
- `end_phase` moved the hash; after clearing, the retried call returned `UNKNOWN_MACHINE` instead of `LIMIT_REACHED`.

From `docs/reference/scripted-year-baseline.json` (legacy artifact, seed 1): `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `finalHash: "362bcd64…"` — a completed 365-day year, but with no evidence for this lens.

## What works

- Locks, deadline rows and dry-run isolation are deterministic under a fixed seed and settle through the same dispatcher/state machinery as real actions.
- The short probe shows a locked call, a phase advance and a real mutation all settle consistently in the same state sequence.

## What is broken or missing

- **F8:** there is no year-scale or per-round counter of locks, deadline reads reached, or dry-run previews, and the scripted-year driver never exercises any of them. "Evidence that the protections hold" is therefore limited to unit/interactive probes, not the committed year artifact.
- The reference artifact is legacy `ruleset: "standard"` with no `artifactHash`, so it cannot validate current realism-v1 behaviour for this lens either.

## Fixes

- Add `phaseLocks` / `deadlineCount` / `dryRunCount` (or event counters) to the reference-year output and/or a dedicated seed-1 operations scenario that exercises a 3-strike lock + dry-run + deadline read.
- Regenerate the seed-1 reference artifact under the current ruleset before using it as evidence.

## Limitation

A 365-day live dispatcher year was not run (a single `end_phase` / `advance_one_day` takes ~5–20 s in this environment; 1,460 ticks would take hours). See [verification.md](verification.md#limitations).

## Evidence classes

- `source-verified`, `runtime-probed` (`probes/probe-settlement.seed1.out`), `reference-artifact` (`docs/reference/scripted-year-baseline.json`).
