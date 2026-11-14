# 05 — One terminal valuation contract; fair rankings and deterministic observations

Sources: BM-6, BM-10 · CS-4, CS-11 · EH-14, EH-15.

## Goal

One terminal state ⇒ one terminal value, labeled with its basis, used
identically by snapshots, observations, season manifests, drivers, and the
leaderboard — with an explicit, published inclusion policy for failed attempts.
Plus: one median implementation and deterministic, year-correct observations.

## Background (as-is)

- `engine/scoring.ts:312-346` — `scoreFarmRun` selects holding vs forced NAV on
  the resolved outcome, but trusts a caller-supplied `outcome`: passing
  `'completed'` for a bankrupt state selects holding NAV (footgun; internal
  drivers mostly omit it, but the API permits it).
- `engine/facade.ts:228-235` (`snapshot().navCents` = holding via
  `openingNavCents`), `engine/state/nav.ts:42-48`
  (`terminalNavCents(state)` defaults to `'completed'`), `engine/observe.ts:453-455`
  (observation `finance.navCents` = holding even when bankrupt) vs
  `season/orchestration.ts:287-301` (`manifest.navCents = snap.navCents` alongside
  `score`, which may be forced). Same terminal state, two "terminal" numbers.
- `season/orchestration.ts:288-337`, `runner/results.ts:705-800`,
  `season/pilot.ts:77-87` — failed attempts stay in medians; three median
  implementations disagree on even counts (`lifecycle-drivers.ts:300` takes the
  upper middle; the other two average); `medianNavByModel` keys by `modelKey`
  only, merging providers; leaderboard picks `sorted[floor(n/2)]` while reporting
  a differently computed median.
- Naming (`engine/state/nav.ts`, `runner/dispatcher.ts:51-61`,
  `engine/tick.ts:73-80`): `openingNavCents`/`terminalNavCents`/`snapshot().navCents`
  never state `holding` vs `forced`; `completedClock` means different things per
  call site.
- `engine/observe.ts:650-721` — notices/paused orders/obligations filter "yesterday"
  by day only; same calendar day in a later year resurrects old records.
- `engine/observe.ts:751,828`, `engine/weather.ts:1033` (+ ~25 other
  `localeCompare` uses) — locale-sensitive ordering can move observation JSON,
  prompt fingerprints, and derived hashes across environments.

## End state

1. Bankruptcy is authoritative: `scoreFarmRun` forces the forced basis whenever
   `bankruptcyReason(terminalState) !== null`, regardless of caller `outcome`
   (keep the parameter for the non-bankrupt case, validate it).
2. Basis-labeled values: `NavValue { cents, basis: 'holding' | 'forced' }`;
   `snapshot()`, observations, manifests, drivers, and reports carry the basis
   explicitly. A test asserts `manifest.navCents === manifest.score.terminal.total`
   **and** `manifest.navBasis` matches the outcome for completed and failed runs.
3. Published inclusion policy: attempt records carry
   `{ outcome, failureClass, excludedFromRanking, evidenceHashes }`; ranking
   aggregates only included attempts and publishes included + excluded counts.
   `medianNavByModel` keys by `provider:modelKey`.
4. One stats module (`runner/stats.ts` suggested): `median` with a single
   documented even-count rule, reused by drivers, leaderboard, and pilot.
5. Year-aware "yesterday" filters and code-unit ordering on every path that can
   reach hashes, prompts, or transcripts (display-only sorting may keep locale
   ordering).

## Step plan

1. Failing tests first: same bankrupt terminal state via snapshot / observation /
   manifest / leaderboard ⇒ identical terminal cents + `forced` basis; failed
   attempt excluded from ranking but present in the all-attempts table;
   even-count median fixture (e.g. `[1,2,3,4]` ⇒ documented value) across all
   three call sites; year-boundary yesterday test (day 200 year 1 vs year 0);
   ordering test with locale-hostile IDs (e.g. `Z-10` vs `z-2`, mixed case).
2. Make bankruptcy authoritative in `scoreFarmRun`; introduce `NavValue`;
   migrate `snapshot`/observation/manifest/report one call site at a time,
   keeping old fields as deprecated aliases until the leaderboard + gates read
   the new ones.
3. Implement the inclusion policy + `provider:modelKey` medians; update reports
   to print both tables.
4. Extract the single stats module; replace all three medians; fix the
   leaderboard representative-run selection to match the reported median rule.
5. Year-guard the yesterday filters; replace ordering comparators on
   hash/prompt/transcript paths with code-unit comparison.
6. Re-run golden/leaderboard fixtures; trailer comparability changes once.

## Acceptance criteria

- [ ] Bankrupt-terminal test: all five surfaces report forced NAV with basis.
- [ ] Manifest consistency test (`navCents === score.terminal.total` + basis).
- [ ] Inclusion-policy test: failed attempts excluded, counted, and auditable.
- [ ] Single median implementation (grep shows one definition; even-count pinned).
- [ ] Provider-scoped medians (two providers × same modelKey ⇒ separate rows).
- [ ] Yesterday + ordering tests green.
- [ ] `bun run check` + `bun test` green; CHANGELOG comparability notes present.

## Verification

- `bun run check` + `bun test`.
- Targeted: scoring/nav suites, season report/leaderboard suites, observe
  suites, new `tests/unit/scoring/nav-basis.test.ts` + `tests/unit/runner/stats.test.ts`
  (suggested). Tip: reuse the task-03 conservation fixtures so price fixes and
  basis fixes are tested together.

## Fidelity guardrails

- Basis labeling must not change valuation math in this task (math corrections
  belong to task 03 / v1 scoring work). This task changes *selection and
  reporting*, and any number movement must be explainable as "same math, now
  consistently the forced basis."
- Do not drop failed attempts from storage to "clean" medians; exclusion is a
  labeled flag on a preserved record (preservation-first).

## Risks / notes

- Published medians will move (holding→forced for failures; even-N medians;
  provider scoping). Announce as a methodology fix, not a model result, and
  keep old-basis columns for one release if consumers need continuity.

## Implementation notes (Nov 2026, task complete)

- The equal-count leaderboard gate was relaxed (not patched around): exclusion makes unequal per-model run counts normal, and crashing season reports on failed seasons would be worse than ranking with published counts. Both `buildLeaderboard` and `validateLeaderboard` accept unequal counts; every entry still carries its own runCount.
- `medianRun` is the run nearest the reported median (lower index wins ties): for even N this is the closest real attempt to the rounded-mean median, and it coincides with the old upper-middle pick in the common cases.
- `pilotMedian` is now a re-export of the single implementation (identical rule as before, so no pilot behavior change); `pilotVariance` stays local.
- `weatherForSprayStop` has no in-src callers and was deliberately left on the raw path.
- `compareCodeUnits` (core/canonical.ts) replaced all 29 `localeCompare` uses on hash/prompt/transcript/catalog paths; the pre-existing scheduler-local `compareIds` already had code-unit semantics and was left alone.
- Paused orders carry `pausedYearIndex` (set at all pause sites, cleared with `pausedDay`); the yesterday filter falls back to the current year for legacy states without it.
- Obligations (`ObligationState`) are a dead seam — no engine code constructs them — so no year provenance was added there; when producers appear they must carry a due year.
- Scheduler-local `compareIds` duplicates the new helper by one line; consolidating it is left to task 10 (zero behavior difference, verified identical semantics).
- Noop-run goldens regenerated (`Golden-Update: true`): first divergence is exactly the first notice-bearing tick; year-0 weather proven bit-identical across all 365 days, so the drift is schema-only, not physics.
