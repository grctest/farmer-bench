# Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that the hub gates every mutation, or is the hub cosmetic?

## What works

- **The hub is not cosmetic:** seed-1 probes show it rejects invalid mutations (P2), tampered snapshots (P4) and deep-invariant violations during ticks (P3/P3b). All 85 domains are live (P6). A run cannot commit a structurally invalid state through the tool boundary.
- **A full seed-1 day drove settlement end to end:** the four-phase walk through `endPhase` reached day 2 with a changed hash at each phase (P3), using the same systems as the provider loop.
- **Committed year-scale seed-1 artifacts exist and pass the hub implicitly:**
  - `docs/reference/scripted-year-baseline.json` (`driver: scripted_farm_year`, 365 days, dispatcher path): seed `"1"` completed with `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `finalHash: "362bcd64...f8c8b"`. The run could not have completed and written a manifest if an invariant had thrown.
  - `realism/bench/bench.json`: seed `"1"` full-year 1,460-tick grid run, `finalStateHash: "a8713b8e...e54c8"`.
- **Snapshot and manifest evidence is verified on read** (P4, `run-manifest.ts:119`), so the persisted year evidence is tamper-evident.

## What is broken or missing for an AI agent

- **No explicit "hub gated this run" record (F4).** Attempt manifests, run results and `docs/reference` rows contain no invariant-check counters, no `boundaryVerdicts` summary, and no hub pass/fail evidence. The only per-domain verdict surface is the game/dashboard UI (`_elysia/app/src/routes/runs.ts:942,1073`, `sessions/observation.ts:9499`). Evidence that the hub gated every mutation across a year is therefore **indirect** (the run completed, state hashes verify), not published.
- **Year-scale live re-probe was not run.** A live 365-day dispatcher walk was impractical in this environment (≈10 s+ per simulated day). The year evidence is the committed reference artifact plus source/probe verification, recorded in `verification.md`. A consumer must not read this report as a live seed-1 year rerun.
- **The committed seed-1 reference year is a loss with zero harvested crop lots** (`harvestedCropLots: 0`, `profitCents: -23045970`). This is not an invariant failure (all 85 domains pass on the opening state), but it means the reference artifact does not demonstrate a profitable end-to-end year; that is an out-of-lens observation for the operator.
- **No attempt-level trace when a hub failure aborts a tick.** `AttemptHarnessFailure` carries the error, but the attempt manifest does not include a structured invariant verdict.

## Fix

- Add a lightweight invariant summary to attempt evidence: e.g. `invariant: { checks: n, failures: 0, finalVerdictsOk: true }` populated by counting hub calls in the dispatcher/tick path, and reuse `stateInvariantVerdicts` on the terminal state at manifest sealing.
- Add a post-run verification step in the CLI/season that re-runs `assertStateInvariants` on the terminal snapshot and records the verdict in the attempt manifest.
- For audited years, optionally run a reduced live probe over a representative subset of days and record the probe seed and output alongside the reference artifact.

## Status

- Evidence: `source-verified`, `runtime-probed` (P3, P6, P4), `committed-reference` (`docs/reference/scripted-year-baseline.json`, `realism/bench/bench.json`).
- Outcome: **hub is live and enforced, but year-scale evidence is indirect (F4)**.
