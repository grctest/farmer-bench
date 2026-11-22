# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that publication is gated, or is the gate cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Ticks in no-op year | 1460 (365 × 4 phases) | `bun run farmbench run --seed 1`: `steps: 1460` |
| Terminal NAV | 21,175,513 cents | same run |
| Terminal state hash | `718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3` | same run |
| Clock after persona-driven 1460 × `endPhase` | day 1, phase morning (year rolled) | `probe.out.season` |
| Dispatcher observation | `ok: true` via `get_observation` | `probe.out.dispatcherObserveOk` |
| Automated evidence sections | v6, v7, v9 only | `--self-check` and `--collect` probes |
| Missing sections | V1, V2, V3, V4, V5, V8 | `--collect` probe |
| Gate ids exercised | V1…V9, all nine | `probe.out.gateIds` |
| Publishable with invented V1/V3 values | **true** | `cli-gates.out`, exit 0 |
| Publishable with a null verifier result wired in | V1/V3 fail | `probe.out.withNullVerifierResults` |

## What works

- The four-phase clock and the season horizon are real and observable: 1460 ticks, matching `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` × `src/farmbench/engine/clock.ts#PHASES.length`, which is exactly the `REFERENCE_TICKS` used by V5 (`gates.ts:10-12,386-400`). The simulated year is not a stub.
- `buildObservation` is populated during the persona run (31 keys including `opportunities`, `workOrders`, `cashFlow`), so the agent can act and observe settlement through the dispatcher.
- The deterministic gate families produce real numbers: V6 23/23, V7 23 strategies/4 seeds, V9 clean boundary. These are recomputed from harnesses, not asserted.

## What is broken or missing for an AI agent

- **The year's observable outputs never become V1–V5/V8 evidence.** No instrument in the public tool surface turns the 1460-tick run into a fairness record, outcome record, archive row, golden coverage, or calibration metric. The `--collect` probe still reports those six as missing.
- **The only fixed-seed scripted reference driver fails.** `bun run farmbench run --seed 1 --driver scripted_farm_year` → `scripted egg sale failed: RESIDUE_REJECTED` (exit 1). `lat.md/validity-evidence.md#Baselines` points to the reference artifact produced by that driver; the failure means the documented evidence source cannot be regenerated in this tree. This is adjacent to the narrow lens but blocks the evidence chain the gates consume.
- **The gate's observable effect is a JSON boolean, with no settlement.** A publishable=true report changes no state, posts no ledger entry, writes no leaderboard row, and withholds no artifact. The release workflow is a dry run and does not consume the report (stage 6/7).
- **Determinism evidence exists but is not wired.** `buildObservation` is cached by state identity (`src/farmbench/engine/observe.ts#cachedObservation`) and the no-op run's terminal hash is stable, so the ingredients for V1 fairness hashes exist; `collectAutomatedValidityEvidence` does not use them.

## Fix

1. Emit a machine-readable evidence bundle at the end of `farmbench run --seed 1` containing v1 (commitment + hashes from the actual run), v2 (outcomes), v3 (verified archive row), v4 (golden coverage), v5 (ticks/NAV from the run), and v8 (calibration report) — then have `--collect --from-run` consume it.
2. Fix the scripted driver's residue-rejected egg sale so the published 365-day baseline can be reproduced, and bind V5 to `scripts/check-reference-year.ts` output.
3. Make publication a real state transition: a `publish` step that consumes the report with live verifiers and is the only path that writes a release artifact; until then, label V1–V9 as advisory in `lat.md/validity.md#Publication gates`.

## Evidence citations

`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/engine/clock.ts#PHASES:4`, `src/farmbench/validity/gates.ts#REFERENCE_TICKS:10-12`, `#evaluateReference:386-400`, `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:109-137`, `src/farmbench/engine/observe.ts#buildObservation:667`; `lat.md/validity-evidence.md#Baselines:7-11`; probes `seed1-run.out`, `probe.out`, `collect.out`, `cli-gates.out`, `release.out`.
