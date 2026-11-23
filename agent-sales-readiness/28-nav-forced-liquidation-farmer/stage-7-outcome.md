# Stage 7 — Outcome

The agent's season is genuinely ranked on realized NAV, but rankability is a publication-side report rather than an agent-facing decision signal. `scoreFarmRun` is called from the run/persistence lifecycle on opening and terminal state, and `RANKABLE_OUTCOMES` feeds `isRankable` across manifests, leaderboards and gates. A bankrupted run still ranks — on the forced basis — so haircuts do reach the leaderboard; a completed run ranks on the holding basis.

## What works

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:596-631`) computes `profitCents = terminal.total − opening.total` and `profitable = profitCents > 0`, always carrying `openingBases`/`terminalBases`. Since `collectRawSums` includes `cash` and `receivables` (`:330-372`), realized sales do move the scored number.
- Live callers: `persistence/run-store.ts:426`, `season/attempt.ts:161,521`, `runner/scripted.ts:781`, `runner/personas.ts:388`, `runner/lifecycle-drivers.ts:1343,1417`, `validity/nightly-harness.ts:195`, `validity/performance.ts:172,362`. This is not a test-only helper. [[lat.md/scoring#Season orchestration]]
- `RANKABLE_OUTCOMES = new Set(['completed','bankrupt'])` (`runner/rankability.ts:9`) is consumed by `shouldExcludeFromRanking` (`:20-27`) and `isRankable` (`:30-32`), which are live in `season/reports.ts:120,168`, `season/orchestration.ts:575`, `runner/results.ts:956,1192`, `season/attempt.ts:540` and `validity/gates.ts:300`. `severity` of failure is preserved via `seasonFailureClass` (`season/attempt.ts`; [[lat.md/scoring#Failure attribution]]).
- `MIN_RANKED_ATTEMPTS = 5` and `isSmallRankedSample` (`rankability.ts:6,42-44`) give a published small-sample disclosure rather than silent suppression.
- The committed artifact shows all three fixed seeds completing and profitable (`docs/reference/scripted-year-baseline.json:16-44`: `+435,967`, `+1,521,078`, `+1,860,325` cents), so the outcome is reachable by the deterministic dispatcher driver.

## What is broken or missing for an AI agent

- **Outcome is not agent-visible.** `buildObservation` exposes no `outcome`, `profitCents`, `rankable` or basis label (Stage 1), so an agent cannot tell whether its strategy is on a ranking path until after the run.
- **Callers can pass an outcome, but it is not a lever.** `scoreFarmRun(opening, terminal, outcome)` accepts a caller-supplied outcome (`:596-601`); it correctly ignores `completed` for a bankrupt terminal state (`:602-605`), but there is no tool that lets an agent choose or verify the outcome — it is a reporting input from the harness.
- **Realized-value attribution is absent.** `profitCents` is a single aggregate; there is no breakdown from `sellSpotLot` revenue to the score delta, so an agent cannot confirm that a particular liquidation improved NAV by the realized cash amount.
- **Documentation drift on profitability.** `lat.md/validity-evidence.md:11` says only one of three seeds is profitable while the committed JSON says three of three ([[lat.md/validity-evidence#Baselines]]); the score's reachability claim is fine, but the published evidence prose is stale.

## How to fix

- Add `outcome`, `basis`, `profitCents` and `isRankable(...)` to the observation's finance view, computed through the same `scoreFarmRun` path used at terminal so the agent sees its standing each phase.
- Emit a per-liquidation score-attribution record (lot book value, quote, cash delta, NAV delta) in `get_nav_breakdown` and in the attempt manifest.
- Reconcile `lat.md/validity-evidence.md:11` with `docs/reference/scripted-year-baseline.json` and add a validity check that asserts the prose claim matches the artifact.

## Evidence

Source-verified: `scoring.ts:596-631`; `rankability.ts:6,9,20-32,42-44`; `season/reports.ts:120,168`; `season/orchestration.ts:575`; `runner/results.ts:956,1192`; `season/attempt.ts:161,521,540`; `persistence/run-store.ts:426`; `runner/scripted.ts:781`; `validity/gates.ts:300`; `docs/reference/scripted-year-baseline.json:16-44`; `lat.md/validity-evidence.md:11`. Fixed-seed probe unavailable this run (F-08); artifact cited instead.
