# 04 — Leaderboard math, exploit/dominance/calibration gates & season fairness

Sources: BENCH-8, BENCH-9, BENCH-10.

## Goal

Leaderboards that are auditable, gates that fail closed on physics (not paperwork), and seasons
that actually run the tier they advertise.

## Background (as-is)

- `runner/results.ts:691-869`, `season/orchestration.ts:313-337` — `buildLeaderboard` requires odd
  `runCount` and equal counts across models (even-N seasons cannot export); two median definitions
  disagree (orchestration averages two middles for even N; `buildLeaderboard` takes upper median).
  `runs[]` stores only `{runId, terminalNavCents, outcome}` — opening NAV, profit, conduct, usage
  for non-median runs are dropped. `compareRunResultRecords` ignores usage/provenance.
- `validity/exploits.ts:262-345,566-596,821-872`, `validity/calibration.ts:42-46,976-1127`,
  `validity/gates.ts:311-350` — risk bots allowed `max(0, round(|profit|×0.1))` margin; `searchExploitBots`
  hashes synthetic ask/spread probes without touching engine state; dominance evidence uses 2 seeds +
  2 hand-picked asks; `REVENUE_GUARDRAIL = {2500, 1_000_000}` is $25–$10k/acre (400× wide);
  `calibrationAcceptanceGate` returns `ok:true/'documented'` for out-of-band values, counted as pass by V8.
- `season/orchestration.ts:220-243` — `executeAttempt` calls `createRun({seed})`, dropping difficulty,
  observability, catalog, competitors, spatial. `FairnessModelEvidence` (`gates.ts:21-30,198-223`) pins
  seed/start/prompt/rules/tools/settings hashes but not inspection/difficulty/observability/perturbation/stance.
  Paired scenarios reuse one seed across tiers (confounded with shared RNG).
  `validity/performance.ts:60-123` — `Date.now()` single-sample budgets conflate engine + provider latency.

## End state

1. Leaderboard: allow even N; single median/quantile definition in one module; `runs[]` carries
   `{runId, openingNavCents, terminalNavCents, profitCents, outcome}` (+ conduct/usage where available);
   `validateLeaderboard` checks median recomputation, not parity.
2. Gates fail closed: `withinBand` (physics truth) separated from `waived` (governance overlay);
   V8 passes only on `(withinBand || (waived && tier==='provisional'))`. No risk-margin allowance.
   `searchExploitBots` replaced/augmented with engine-executed full-farm replays
   (kiter / defaulter / terminal-liquidator drivers against a real RunStore). Dominance evidence
   requires meaningful seed/strategy counts (no 2×2 passes).
3. Season fairness: `executeAttempt` threads `{catalog, difficulty, observability, competitors, spatial}`;
   V1 pins all knobs (inspection, stance, difficulty, observability, perturbation) + commitment match.
   Paired tiers get distinct seeds (or documented seed-derivation per tier). Engine vs provider latency
   reported separately with `performance.now()`-based multi-sample budgets (ties into task 10's harness).

## Step plan

1. Leaderboard first (depends on task 01's dual-basis scores): extend `runs[]` schema, unify median,
   drop odd-only gate; add recomputation tests (exported median == recomputed quantile; even-N exports).
2. Split `withinBand`/`waived` in calibration evidence; update V8 gate + tests (documented-but-out-of-band
   no longer passes as green). Tighten or tier-scope `REVENUE_GUARDRAIL` with explicit provisional tiers.
3. Replace synthetic exploit probes with engine-executed sweeps (start with one kiter + one defaulter +
   one terminal-liquidator driver; assert they move NAV/settlement, not just hash statistics). Remove the
   10% risk-margin allowance; add tests proving a +10% gaming run now fails.
4. Thread season knobs end-to-end (orchestration → `createRun` → fairness evidence → commitment check);
   add a test that hard/stress attempts do not run standard physics (e.g. assert spatial/competitor
   subsystems active or difficulty label present in run config). Fix paired-seed confounding.
5. Split timing into `engineMs` vs `providerMs` with multi-sample median/p95 (coordinate with task 10;
   the gate-threshold change lands here, the harness optimization lands there).

## Acceptance criteria

- [ ] Even-N seasons export; median definition single-sourced and recomputation-tested.
- [ ] Non-median runs auditable from the leaderboard artifact (opening/terminal/profit/outcome present).
- [ ] Out-of-band-but-`documented` calibration no longer counts as V8 pass (test proves it).
- [ ] At least one engine-executed exploit sweep per class (kiter/defaulter/liquidator) with NAV effect assertions.
- [ ] Hard/stress season attempts provably differ from standard physics; V1 pins all knobs.
- [ ] `bun run check` + `bun test` green.

## Fidelity guardrails

- Tightening gates must make the sim *more* honest, not narrower: prefer widening evidence (more seeds,
  more strategies, full-farm replays) over narrowing acceptance bands to make tests pass.
- Do not "fix" exploit findings by capping legitimate strategies; fix the physics or the settlement math (task 01).

## Risks / notes

- Leaderboard schema change is a comparability break — CHANGELOG trailer required.
- Perf-budget numbers will move when engine/provider latency is split; update `validity/performance.ts`
  thresholds with justification, not to make CI green.
