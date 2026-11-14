# 08 — Validity gates that measure: executed bots, enforced bands, honest harnesses

Sources: VAL-1, VAL-2, VAL-3, VAL-4, VAL-5, VAL-6, VAL-7 · PF-13.

## Goal

Every publication gate recomputes its claim from artifacts (run id, seed, state
hash, archive hash) instead of trusting flags, constants, or hand-authored
numbers. After this task: exploit bots run through the engine; calibration
tolerance actually binds; waivers are scoped and round-trip; V9 measures the
real tool boundary with real secrets; methodology checks compute independently;
nightly/perf harnesses cannot pass on empty samples or mismeasured work; and
baselines/counterfactuals recompute rather than accept caller-supplied values.

## Background (as-is)

- `validity/exploits.ts:329,433,794-874` — canonical bots return hand-authored
  results (e.g. `result('null', -1, …)`); `collectExploitSuiteEvidence` counts
  `marginHeld` on those static numbers. Default inputs pass by construction, so
  V6/V7 can pass with a live arbitrage (e.g. the task-03 paths) present.
- `validity/calibration.ts:815-919` — `tolerancePct` is required but never used
  in `evaluateCalibrationBand` (strict `min`/`max` compare); `:994-1005`
  acceptance returns `ok: true` for any `documented` set; `:1029-1135` waivers
  are permanent `bandId` allowlists with no observation/version/expiry scope.
  `validity/evidence.ts:163-192` drops `waived` when parsing, so accepted
  deviations fail V8 (`validity/gates.ts:360-386`).
- `validity/evidence.ts:108-114` + `validity/capabilities.ts:14-20,107-119` —
  automated evidence always injects `declaredToolsOnly: true` (the exact field V9
  requires); secret scan defaults to empty payloads and matches literal names
  (`OPENROUTER_API_KEY`) rather than secret values.
- `validity/methodology.ts:24-157` — `navIdentity` reuses the ledger helper it
  checks; `noArbitrage` uses hand-picked losing prices; thermal/feed checks test
  one monotonic pair. Smoke tests, not coverage.
- `validity/nightly-harness.ts:186-255` — `blocked` ignores sample counts
  (`examples: 0` passes); driver band compares against a throwaway
  `createRun({ seed })` opening instead of the driver's own `openingNavCents`.
- `validity/performance.ts:135-153` — the `tick` budget wraps
  `createRun + endPhase` (construction, not a tick); `dispatch_round` /
  `provider_day` budgets are declared but never measured.
- `validity/counterfactual.ts:56-150`, `validity/baselines.ts:105-194`,
  `validity/gates.ts:316-328` — `sameSeed`/`viable` caller-supplied;
  `archiveUnchanged` defaults true without an expected hash; baseline
  `navCents`/`finalHash` accepted without recomputation; V5 hardcodes
  `ticks === 1460`.

## End state

1. Bots execute: each `EXPLOIT_BOT_SPEC` runs through the real
   dispatcher/engine on fixed seeds; profit/score derive from resulting states;
   unexecutable bots fail closed. (Run before **and** after task 03; several
   bots should start failing pre-fix and pass post-fix.)
2. Tolerance binds: `withinBand` uses `min/max ± tolerance`; waivers scope to
   `{ bandId, sourceVersion, observationRange, expiry, rationale }` and never
   auto-accept future deviations; the parser round-trips `waived`; V8 honors it.
3. V9 measures: tool boundary = actual provider tool list vs declared allowlist;
   secret scan receives configured secret values; evidence records both.
4. Methodology computes independently (separate implementation or randomized
   `fast-check` regimes/seeds), not via the helper under test.
5. Nightly enforces minimums (`examples`, `driverSamples`) in `blocked` and uses
   each driver's own `openingNavCents`.
6. Perf suite times one `endPhase` on a prebuilt run (+ `dispatch_round`,
   `provider_day` measurements); budgets stay provisional but now measure the
   labeled work — this unblocks honest task-11 measurement.
7. Counterfactual/baseline/V5 recompute: require expected archive hashes,
   reject same-run comparisons, recompute baselines from committed seeds,
   derive expected ticks from run config instead of `1460`.

## Step plan

1. Characterization first: run the current gates and record what passes today
   (this is the "before" snapshot). Then write the failing tests: engine-executed
   bot that arbitrages a task-03 path pre-fix (expect margin violation caught);
   tolerance-boundary fixture (observation inside tolerance but outside band ⇒
   pass); waived-deviation round-trip (accept ⇒ V8 pass); fabricated-baseline
   rejection; zero-sample nightly ⇒ blocked.
2. Implement in dependency order: tolerance + waiver scope + parser round-trip;
   V9 measurement; bot execution harness; methodology independence;
   nightly/perf/counterfactual/baseline fixes.
3. Re-run the "before" snapshot: every previously-passing-but-meaningless gate
   must now either still pass *for a measured reason* or fail with evidence.
4. Trailer all band/gate threshold changes as comparability-affecting.

## Acceptance criteria

- [ ] At least one engine-executed bot demonstrably exercises a former BM-8
      path (fails pre-task-03-fix, passes post-fix — coordinate sequencing).
- [ ] Tolerance-boundary + waiver round-trip tests green; no permanent
      band-scoped auto-accept remains (grep `decision: 'accept'` shows scoped
      records with version/expiry).
- [ ] V9 evidence derives `declaredToolsOnly` from the actual tool list and
      scans real secret values (test with a canary secret in a payload).
- [ ] Zero-sample nightly returns blocked; driver bands use own openings.
- [ ] Perf suite measures prebuilt-run tick + both missing budgets.
- [ ] Fabricated baselines/counterfactuals rejected; V5 ticks derived.
- [ ] `bun run check` + `bun test` green.

## Verification

- `bun run check` + `bun test`.
- Targeted: validity suites, `scripts/validity-gates.ts`,
  `scripts/methodology-check.ts`, `scripts/calibration-report.ts`. Tip: keep the
  "before" snapshot output in the task PR description to prove the gates got
  stricter, not just different.

## Fidelity guardrails

- Stricter gates must come with *better evidence strings*, not just more red:
  every failure cites bundle/seed/state/prompt/tool/settings hashes so it
  reproduces without re-running the benchmark.
- Do not tune bands to make current engine output pass; bands change only with
  sourced rationale + version + expiry (same waiver discipline).

## Risks / notes

- Several gates will start failing (that is the point). Sequence communication:
  land 01/03/05 first so failures reflect remaining work, not already-fixed bugs.
- Bot execution through the engine is slower than static checks; bound the
  default seed set and keep the full sweep in nightly, not per-PR.
