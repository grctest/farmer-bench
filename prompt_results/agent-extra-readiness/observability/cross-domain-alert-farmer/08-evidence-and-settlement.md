# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that alert ordering and uniqueness hold, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/README`/root `README.md` states that `bun run farmbench run --seed 1` advances a no-op run through the dispatcher for one 365-day year and that `farmbench run --driver scripted_farm_year` is the deterministic 365-day reference driver. `lat.md/runner-scripts.md#Scripted farm driver` points to `docs/reference/scripted-year-baseline.json` and `bun run reference:year`. `lat.md/validity-evidence.md#Baselines` calls that artifact reproducibility evidence rather than a profitability claim.

## What works

- A `--seed 1` no-op season advanced 1460 ticks (365 days × 4 phases) via `src/farmbench/engine/facade.ts#endPhase:232`. Sampling at ticks 0, 365, 730, 1095, and 1459 produced 0, 1, 2, 0, and 0 alerts respectively; the observed severities were `[]`, `[high]`, `[high,low]`, `[]`, `[]`.
- No severity inversion was observed across all 1460 builds: `alertPriorityViolationsAcrossAllTicks: 0`. For the common seed-1 path the fan-in ordering is deterministic and correct.
- The payable-wall alert is grounded in real settlement: `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` supplies both `get_upcoming_obligations` and `Observation.cashFlow` (probe `plan.data.shortfallCents` matched the observation's message exactly), and the follow-up borrow posted a balanced ledger entry that cleared the alert (stage 7). This is not cosmetic in the small-list case.
- `get_zone_alerts` exposes raw critical severity (`probe zoneTool`: `severity:"critical"`, full `causeChain`) even when the merged view downgrades it.

## What is broken or missing for an AI agent

- The season evidence is **vacuous for the defects found**: a no-op seed-1 year never exceeds 2 alerts, so neither the `slice(-25)` inversion (needs >25) nor duplicate crowding (needs repeated ids) nor the post-sort cash append (needs a payable wall) is exercised. With 0–2 alerts the ordering guarantee trivially holds.
- The reproducible evidence driver is unavailable in this tree: `bun run farmbench run --seed 1 --driver scripted_farm_year` exits 1 with `Canonical JSON does not allow values of type undefined` (the separate publication-gate audit recorded a different seed-1 abort, `RESIDUE_REJECTED`, suggesting an externally edited/drifted tree). `bun run reference:year` therefore cannot regenerate the alert-ordering evidence artifact from a profitable-looking script.
- No published artifact records alert id counts, severity sequences, or trimmed ids per round, so `lat.md/validity-evidence.md#Baselines` cannot be used to assert "ordering and uniqueness hold" — only that the clock advanced.

## Fix

1. Add a bounded per-run alert-evidence record (`alertCount`, `uniqueAlertIds`, `severitySequence`, `trimmedAlertIds`) to the run archive via `src/farmbench/persistence/run-manager.ts#finishManagedRun`, and have `scripts/check-reference-year.ts` assert a monotone severity sequence in addition to NAV/hash.
2. Resolve the seed-1 scripted driver abort (`src/farmbench/runner/scripted.ts#runScriptedFarmYear`) before regenerating `docs/reference/scripted-year-baseline.json`; add a golden assertion that a derived payable-wall state yields the high alert before any low alert.
3. Add a stress scenario with >25 alerts and repeated ids to the nightly harness (`src/farmbench/validity/nightly-harness.ts#runNightlyHarness`) so prompt trimming is regression-tested.

## Evidence citations

`src/farmbench/engine/facade.ts#endPhase:232`; `src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/providers/prompt.ts#buildDayPrompt:190`, `:320-326`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `src/farmbench/runner/scripted.ts#runScriptedFarmYear`; `src/farmbench/persistence/run-manager.ts#finishManagedRun`; `docs/reference/scripted-year-baseline.json`; `--seed 1` probe fields `F_season`, `actionChain`, `zoneTool`, and the CLI scripted-year run.
