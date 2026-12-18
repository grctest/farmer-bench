# Calibration waiver scope audit (re-run)

Lens: **a deviation review cannot keep a band green past its scope** (band,
source, source version, observed range, expiry), audited end to end through the
public tool surface and the 365-day season.

Prompt: `prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md`.
Repo: `/workspace/farmer-bench`. Audited checkout: current working tree.

**Method (operator constraint).** This is a deliberate re-run to verify whether
prior findings were fixed. No tests, benchmarks, season simulations, CI checks
or fixed-seed `--seed 1` dispatcher probes were run; runtime behavior was **not**
re-probed. Every claim below is a fresh static trace of a file/symbol pair and
its live-caller chain against the **current** source, which the prompt accepts
in place of a `--seed 1` probe (prompt section 6). The prior report in this
folder was treated only as a historical lead. Line numbers are from the audited
checkout and were re-confirmed during this run.

**Result of re-run:** none of the eleven prior findings were resolved. The
calibration scope checks in `deviationReviewFor` are real and fail closed in the
producer, but the V8 consumer does not recompute them; no run-derived band
evidence reaches V8; and the bands/reviews are not on the agent tool surface.
See the "Resolved since prior audit" subsection in `findings-and-fixes.md`.

**Reading scope.** All non-test `lat.md` docs were in scope (no `plans/`,
`deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`), plus the root `README.md`.
The lens-central docs were read in full: `validity.md` (especially
`#Calibration and performance` and `#Publication gates`), `validity-evidence.md`,
`scoring.md`, `scripts-and-tooling.md`, `season-workflows.md`, `catalog.md`,
`catalog-domains.md`, `catalog-loaders.md`, `catalog-provenance` references,
`public-api.md`, `api-barrels.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `tools.md`, `scheduler.md`, `error-model.md`,
`provenance-integrity.md`, `invariants.md`, `architecture.md`, `simulation.md`,
`state-model.md`, `design-decisions.md`, `cli-and-operations.md`,
`cli-commands.md`, `runner-internals.md`, `runner-scripts.md`, `testing.md`,
`agent-memory.md`, `precision-agronomy.md`, `information-programs.md`,
`environmental-systems.md`, `crop-operations.md`, `crops.md`, `land-water.md`,
`weather.md`, `finance.md`, `finance-night.md`, `events-markets.md`,
`community-welfare.md`, `compliance-trade.md`, `core-primitives.md`,
`enterprise-economics.md`, `machinery-labor.md`, `livestock.md`,
`livestock-systems.md`, `flowers.md`, `marketing-channels.md`,
`nutrient-herd-detail.md`, `spatial-internals.md`, `spatial-realism.md`,
`operator-dashboard.md`, `persistence.md`, `persistence-formats.md`,
`engine-support.md`, `web-client.md`, `providers.md`, `glossary.md`, `lat.md`.
Every remaining non-test doc was passed over its section structure and searched
for calibration/waiver/deviation content. Out-of-scope docs (`plans/`,
`deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) were not read as sources.

## Documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 | [Orientation](01-orientation.md) | Not agent-visible; operator script only |
| 2 | [Band evaluation](02-band-evaluation.md) | Static observations only; run-derived sweep dead in production |
| 3 | [Deviation lookup](03-deviation-lookup.md) | Pure scope filter, producer-only |
| 4 | [Scope validation](04-scope-validation.md) | Band/source/range/expiry enforced; version scope nominal |
| 5 | [Expiry check](05-expiry-check.md) | Enforced in producer; wall-clock date; not re-checked at V8 |
| 6 | [Waiver probe](06-waiver-probe.md) | Producer rejects all bad scopes; V8 trusts the boolean |
| 7 | [Acceptance gate](07-acceptance-gate.md) | Fail-closed producer; V8 trusts waivers; permanently red |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) | No season evidence; release artifact only |

## Findings summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 2 | F1, F2 |
| Medium | 5 | F3, F4, F5, F6, F10 |
| Low | 4 | F7, F8, F9, F11 |

Full detail, live-caller chains and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

Key results:

- The scope checks in `src/farmbench/validity/calibration.ts#deviationReviewFor`
  are real and fail closed for band, source, range, expiry and source-version
  metadata (verified fresh at calibration.ts:1604-1631).
- The **V8 gate does not recompute them**:
  `src/farmbench/validity/gates.ts#evaluateCalibration` passes an out-of-band
  metric on a caller-supplied `waived` boolean and no production verifier exists
  for V8 (F1).
- **No run-derived band evidence reaches V8**:
  `src/farmbench/validity/calibration.ts#runCalibrationSweep` has only a test
  caller; the live report evaluates static catalog/engine observations (F2).
- Calibration bands and review rules are **not on the agent tool surface**; the
  only calibration-named tools are forecast scoring and machine calibration
  (F3).
