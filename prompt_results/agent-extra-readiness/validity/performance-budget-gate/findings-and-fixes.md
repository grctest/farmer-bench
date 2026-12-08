# Findings and fixes

## F14-1 — Medium — Per-budget suite is not on the release path

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/performance.ts#runPerformanceSuite`
  → `#measureBudget` → `#checkBudget`; caller
  `scripts/validity-gates.ts#runSelfCheck` (`:357,381-388`).
- Why: `--self-check` is not among `RELEASE_COMMANDS`
  (`scripts/release.ts:118-190`). Only the p95 baseline comparison runs during
  release (`runCollection`). A regression on a single hot-path budget (tick,
  observation, dispatch, scoring) is therefore advisory.
- Exact fix: add a `--self-check` (or a dedicated `--performance-budgets`)
  step to `RELEASE_COMMANDS` before `validity-gates --collect`, and make its
  exit code blocking.
- Positive regression: force one budget over its limit; release must stop at
  that step.
- Negative regression: healthy budgets keep release green past the step.
- Re-verified: `scripts/release.ts:118-190` (RELEASE_COMMANDS has no
  `--self-check` step); `scripts/validity-gates.ts:357,381-388`
  (`performance.pass` only feeds `harnessPass` in `--self-check`)
  (source-verified).
- Improved fix: prefer the dedicated `--performance-budgets` flag over adding
  the whole `--self-check`. `runSelfCheck` also runs the metamorphic, exploit,
  dominance and capability suites plus a second full performance profile
  (`scripts/validity-gates.ts:350-359`), duplicating the `validity-gates --collect`
  step and adding minutes to every release. Wire
  `runPerformanceSuite()` behind that flag, exit nonzero on `!pass`, and add
  the step to RELEASE_COMMANDS before `validity-gates --collect`.
- Improved positive regression: with `tick` maxMs forced to 0 in a scratch
  copy, release stops at the new step.
- Improved negative regression: healthy budgets keep release green past the
  step.

## F14-2 — Medium — Missing profile label is silently skipped on the release compare

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/performance.ts#comparePerformanceProfile`
  (`:638-642`); caller `scripts/validity-gates.ts#runCollection` (`:661`).
- Why: unknown labels hit `continue`, so a dropped realism-heavy or grid case
  produces no failure. `--profile` guards this with its own `labelCoverage`
  (`scripts/validity-gates.ts:280-311`) but `runCollection` does not.
- Exact fix: call `comparePerformanceProfileStrict` (or assert
  `REQUIRED_PROFILE_LABELS` are all present) inside `runCollection`.
- Positive regression: remove one sample label; `--collect` must exit nonzero.
- Negative regression: full profile still passes.
- Re-verified: `src/farmbench/validity/performance.ts:638-642` (unknown label
  hits `continue`), `:651-677` (strict flags a *profile* label missing from the
  baseline, not a baseline label missing from the profile);
  `scripts/validity-gates.ts:661` (`runCollection` uses the non-strict
  compare); `scripts/validity-gates.ts:280-311` (`--profile`'s own
  labelCoverage) (source-verified).
- Improved fix: `comparePerformanceProfileStrict` does **not** close this gap -
  it iterates `profile.samples`, so a label absent from the profile entirely is
  never visited. Factor the labelCoverage block out of `runProfile`
  (`scripts/validity-gates.ts:280-311`) into a shared helper and assert
  `REQUIRED_PROFILE_LABELS` (or `Object.keys(PERFORMANCE_BASELINE.expectedP95Ms)`)
  are all present in `runCollection`, failing `publishable` when not.
- Improved positive regression: delete one sample from the profile; `--collect`
  exits nonzero naming the missing label.
- Improved negative regression: the complete profile still passes.
- Cross-report: realism-performance-parity-gate-farmer F17-2 proposes adding
  realism labels to the same coverage set; implement the coverage assertion
  once here and let F17-2 only add labels.

## F14-3 — Medium — Calibration acceptance permanently blocks the release chain

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate`
  → `scripts/calibration-report.ts#runCalibrationReport`
  (`:1310,1351-1359,1443-1446`) → `scripts/release.ts#RELEASE_COMMANDS`.
- Why: `market-analyst-accuracy` and `market-analyst-bias` have no observation,
  so the gate returns `ok:false`, `calibration:report` exits 1, and the release
  stops there every time. No downstream gate (performance parity, publish) can
  ever be the deciding one, which hides whether those are live.
- Exact fix: either record the two analyst observations, add them to a documented
  exclusion registry, or run `calibration:report --report-only` in release while
  keeping the acceptance gate as a separate explicitly-named blocking step.
- Positive regression: with the bands resolved/waived, the step passes and a
  later deliberately-broken step is the one that blocks.
- Negative regression: a genuinely out-of-band value still exits 1.
- Re-verified: `src/farmbench/validity/calibration.ts:1409-1430` (missing
  observations block), `:314-333` (the three deliberately-red blockers);
  `scripts/calibration-report.ts:1306-1310,1350-1359,1442-1446` (exit 1 unless
  `--report-only`) (source-verified).
- Fix assessment: Needs improvement. The "documented exclusion registry" option
  already exists as `CALIBRATION_ACCEPTANCE_BLOCKERS` and deliberately does not
  change the red verdict, so it is not a fix by itself. Choose explicitly
  between (a) supplying the two operator observations, or (b) running
  `calibration:report --report-only` inside RELEASE_COMMANDS and adding a
  separately named blocking step (e.g. `calibration-acceptance`).
- Improved note: the calibration step is the 8th of 13 release commands
  (`scripts/release.ts:129-139`), so today `validity-gates`, `validity-publish`,
  `nightly-gate`, `reference-check`, `golden`, `cli-help` and `smoke` can never
  run in a release at all - the impact is wider than "hides whether those gates
  are live".

## New findings (enhancement pass)

## NEW-01 - Medium - `--profile` exit code ignores the p95 baseline comparison

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `scripts/validity-gates.ts#runProfile`
  (`scripts/validity-gates.ts:278-319`); comparison authority
  `src/farmbench/validity/performance.ts#comparePerformanceProfile`
  (`:623-649`).
- Why: `runProfile` computes `comparison = comparePerformanceProfile(profile)`
  (`:279`) and embeds it in the artifact, but the artifact's `pass` is
  `labelCoverage.pass && parityView.pass` (`:311`). `comparison.pass` - which is
  what carries the p95-versus-baseline verdict - is never consulted, so an
  inflated p95 exits 0 as long as every label is present and grid parity
  holds. Only the release `--collect` path blocks on it.
- Exact fix: set `pass: comparison.pass && labelCoverage.pass && parityView.pass`
  (comparison already aggregates parity failures and p95 breaches).
- Positive regression: inflate one sample's p95 past
  `expected * toleranceMultiplier`; `--profile` must exit 1 and name the label
  in `comparison.failures`.
- Negative regression: a profile inside tolerance still exits 0.
- Cross-report: the same defect is recorded as NEW-03 in
  realism-performance-parity-gate-farmer; this NEW-01 is the canonical ID.

## NEW-02 - Low - `performanceProfileGate`/`comparePerformanceProfileStrict` published with no caller

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/performance.ts#performanceProfileGate`
  (`:689-698`), `#comparePerformanceProfileStrict` (`:651-677`).
- Why: a repo-wide grep finds no call site for `performanceProfileGate`; the
  only caller of `comparePerformanceProfileStrict` is `performanceProfileGate`
  itself. Neither `--profile` nor `runCollection` uses the strict path
  (`scripts/validity-gates.ts:279,661` call the non-strict compare), so the
  strict option is dead despite being documented in `lat.md/validity.md:61`.
- Exact fix: either call `performanceProfileGate(profile, { strict: true })`
  from `runProfile`/`runCollection` together with the label-coverage helper from
  F14-2, or delete both exports and keep one comparison authority.
- Positive regression: a profile containing a label absent from
  `expectedP95Ms` fails the strict gate.
- Negative regression: the default gate verdict is unchanged for a complete,
  in-baseline profile.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F14-1 | Confirmed; fix improved (dedicated `--performance-budgets` step) |
| F14-2 | Confirmed; fix corrected (strict compare does not catch missing labels) |
| F14-3 | Confirmed; fix clarified (blocker registry already exists; choose data vs report-only) |
| NEW-01 | New - Medium - `--profile` ignores `comparison.pass` |
| NEW-02 | New - Low - dead `performanceProfileGate`/strict helper |

Counts: confirmed 3, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 2. Verdict unchanged: Partially functional.
