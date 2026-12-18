# Findings and fixes - baseline recompute

Severity definitions used here:

- **Critical** - a supplied claim decides a mandatory publication gate with no recomputation.
- **High** - the baseline release path is guaranteed to fail, or a public surface bypasses the recompute.
- **Medium** - wiring/observability gaps that weaken the guarantee without directly deciding release.
- **Low** - documentation, metadata, robustness or dead-helper defects.

Counts: **1 Critical, 4 High, 5 Medium, 7 Low**.

## Critical

### C1. V5 accepts a caller-supplied reference NAV with no recomputation

- Where: `src/farmbench/validity/gates.ts#evaluateReference` (lines 933-946);
  `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (lines 175-179);
  `src/farmbench/validity/gates.ts#ValidityVerifiers` (lines 131-162, no `verifyReference`).
- Live-caller chain: `ValidityEvidence.v5` (from
  `src/farmbench/validity/evidence.ts#normalizeEvidenceInput`, line 355) ->
  `evaluateValidityGates` (lines 539-540) -> `validityReleaseReport` ->
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (lines 91-102) ->
  `src/farmbench/cli.ts#runCli` `publish`/`validity` (lines 275-314).
- Evidence: the pass condition is only `ticks === REFERENCE_TICKS && Number.isFinite(navCents) && viable`.
  Tests pass a fabricated `v5: { ticks: 1460, navCents: 21_840_453, viable: true }`
  (`tests/unit/validity/release-verifiers.test.ts`, line 70;
  `tests/unit/validity/mandatory-gates-fail-closed.test.ts`, line 154). The committed reference
  artifact - the only real 365-day baseline - is never consulted by V5, and the one helper that
  could compare it (`src/farmbench/validity/reference-sample.ts#resolveReferenceSampleGate`) is
  test-only, while `collectPartialReferenceEvidence` has no caller (see M2).
- Effect: an agent or operator can publish a "farm feasibility" pass from an arbitrary finite
  NAV. This is exactly the "supplied evidence is authoritative" failure the lens targets.
- Fix: add `verifyReference?: () => ReferencePolicyEvidence | null` to `ValidityVerifiers`,
  implement it by recomputing the committed scripted year (or by wiring
  `collectPartialReferenceEvidence` against `docs/reference/scripted-year-baseline.json`), and
  make `evaluateReference` fail closed when the verifier is absent or its result differs from the
  supplied policy.

## High

### H1. Committed baseline input contradicts its own beatability rule

- Where: `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` (lines 110-133):
  `survivalistNavBySeed: { '1': 15_075_711 }` (line 132) vs `cash_out` `navCents: 17_243_161`
  (line 126).
- Live-caller chain: `COMMITTED_BASELINE_GATE_INPUT` ->
  `evaluateRecomputedBaselineReleaseGate` (lines 245-291) ->
  `evaluateBaselineReleaseGate` (lines 210-237; failure at 226-230) ->
  `scripts/validity-gates.ts#runSelfCheck` (line 407) and `#runCollection` (line 646) ->
  `scripts/release.ts#RELEASE_COMMANDS` validity step with `--baseline committed` (lines 140-157)
  -> `runReleaseWorkflow` stops on nonzero (lines 291-303).
- Evidence: 15,075,711 <= 17,243,161 (shortfall 2,167,450c), so `pass` is false. If the rerun
  measures a different heuristic NAV the one-cent mismatch check (lines 320-329) fails instead;
  if it measures a different operator NAV/hash the mismatch check (lines 265-277) fails. The
  gate cannot pass under any rerun outcome. The paired driver-band check
  `cash-out-below-survivalist` (`src/farmbench/runner/lifecycle-drivers.ts`, lines 738-753)
  expects the opposite ordering, confirming one side is stale. Corroboration: at the committed
  seed-1 opening NAV of 35,110,638c the committed `null` (12,083,605c) and `survivalist`
  (15,075,711c) rows are 0.34x and 0.43x, below their published 0.5 band floors
  (`DRIVER_BANDS`, lines 304-309, 338-343).
- Effect: the release workflow's validity step is blocked by construction; the baseline gate can
  never demonstrate a passing baseline.
- Fix: regenerate the constant from the shipped engine (`scripts/baseline-emit.ts`), then either
  commit the measured values or, if `survivalist <= cash_out` is genuinely true, change the gate
  rule to compare against the strongest supplied baseline and publish that rule plus a matching
  `DRIVER_BANDS` update. Add a unit test that feeds `COMMITTED_BASELINE_GATE_INPUT` through
  `evaluateRecomputedBaselineReleaseGate` with injected recompute functions so the internal
  contradiction is caught without a 365-day run.

### H2. Baseline gate is outside the publication gate

- Where: `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (lines 63-149) and
  `PublicationGateResult` (lines 37-52) have no baseline input; `scripts/validity-gates.ts#runCollection`
  computes `publishable` without `baselineGate` (lines 686-687) and writes `baselineGate` only
  into the output (line 700) and the exit code (line 707).
- Live-caller chain: `src/farmbench/cli.ts#runCli` (lines 275-314) -> `evaluatePublicationGate`;
  `scripts/release.ts#flattenValidityEvidence` (lines 334-351) writes only `collection['evidence']`
  to the file `publish` reads, dropping `baselineGate`.
- Effect: `farmbench publish --evidence dist/validity-evidence.json` cannot be blocked by a
  baseline regression; only the wrapper script's earlier exit code stops the sequence, and an
  operator running publish directly bypasses baselines entirely. `--baseline` on publish is
  silently ignored (the CLI help, lines 47-48, does not document it).
- Fix: add an optional `baselineGate` section to `ValidityEvidence` (or a `verifyBaseline`
  verifier) and fail publication when it is supplied and failing; include `baselineGate.pass` in
  `runCollection`'s `publishable`.

### H3. Public recompute API accepts a fabricating heuristic function

- Where: `src/farmbench/validity/baselines.ts#RecomputedBaselineOptions.recomputeSurvivalistNav`
  (lines 94-101), consumed at lines 308-315.
- Live-caller chain: `evaluateRecomputedBaselineReleaseGate` is exported by
  `src/farmbench/public/ops-validity.ts` (line 14) and `src/farmbench/api-manifest.json`
  (line 549); `tests/unit/validity/recompute.test.ts` (lines 315-375) uses an injected function
  returning `measured.navCents + 1_000_000` and asserts `honest.pass === true` (line 336).
- Effect: a caller can make the survivalist heuristic look arbitrarily strong with no hash,
  outcome or state evidence, defeating the "recompute from committed seed" guarantee on that row.
- Fix: remove the option from the public signature (move it to a test-only wrapper), or require
  the override to return `{ navCents, finalHash, outcome }` and compare all three.

### H4. `reference:check` fails on README prose drift

- Where: `scripts/check-reference-year.ts` (lines 240-257) builds
  `seeds 1–3: <profits> cents` from the recomputed attempts and requires it in the root
  `README.md`; `README.md` has no such line.
- Live-caller chain: `package.json` `reference:check` (line 34) -> `bun run check` (line 15) and
  `scripts/release.ts#RELEASE_COMMANDS` `reference-check` (line 184).
- Effect: even with a matching artifact, the full reference check exits 1 on a documentation
  mismatch. The `lat.md/validity-evidence.md` half of the same check does match.
- Fix: add the profit line to `README.md` (or drop the README entry from `proseSources` if the
  root README is not meant to carry baseline figures), then regenerate the artifact if needed.

## Medium

### M1. No persisted baseline evidence; dashboard is a constant `not-recomputed`

- Where: `src/_elysia/app/src/baseline-evidence.ts#buildBaselineEvidence` (lines 118-135)
  always returns `not-recomputed`/`not-reported`; `releaseReady` ignores it
  (`src/_elysia/app/src/validity-summary.ts`, line 535).
- Live-caller chain: `src/_elysia/app/src/routes/runs.ts#validitySummaryFor` (line 168) ->
  `buildValiditySummary` (line 538) -> `buildBaselineEvidence`.
- Effect: a run can show `releaseReady: true` next to an unverified baseline forever; the rerun
  verdict never becomes observable run evidence.
- Fix: persist the `baselineGate` verdict as an evidence section and render it on the card, with
  `not-recomputed` only when no artifact exists.

### M2. `collectPartialReferenceEvidence` is published but has no caller

- Where: `src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence` (lines
  183-254); exported by `src/farmbench/public/ops-validity.ts` (lines 104-109) and pinned in
  `src/farmbench/api-manifest.json` (line 413).
- Live-caller chain: none. Grep across `src/`, `scripts/` and `tests/` finds only the definition
  and the barrel re-export. `resolveReferenceSampleGate` is called only by
  `tests/unit/validity/reference-attestation.test.ts`.
- Effect: the documented V5 attestation never runs; the V5 hole in C1 stays open.
- Fix: wire it into a `verifyReference` verifier (C1), or remove it from the public barrel and
  the manifest if it is not intended to be used.

### M3. `--self-check --baseline <file>` silently ignores the file

- Where: `scripts/validity-gates.ts` line 111:
  `baseline: argumentValue(args, '--baseline') === 'committed'`.
- Live-caller chain: `main` (lines 109-116) -> `runSelfCheck` (lines 335-431), where
  `pass` uses `(baselineGate?.pass ?? true)` (line 429).
- Effect: an operator who passes a baselines JSON path (accepted by the `--collect` path, lines
  632-643) gets a green self-check with no baseline gate and no warning.
- Fix: parse the value - `committed` or a readable file - and reject anything else with exit 2;
  never silently default to "no baseline".

### M4. Baseline horizon is a magic 365 instead of the clock contract

- Where: `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` line 252
  (`options.days ?? 365`); `scripts/baseline-emit.ts` line 14 (`DEFAULT_DAYS = 365`).
- Live-caller chain: same as H1 (validity-gates -> release).
- Effect: V5 derives its horizon from `DAYS_PER_CROP_YEAR × PHASES_PER_DAY`
  (`src/farmbench/validity/gates.ts`, lines 19-22, 933-946) while the baseline gate hardcodes 365;
  a calendar change would make the two gates disagree silently.
- Fix: default to `DAYS_PER_CROP_YEAR` from `src/farmbench/core/calendar.ts`.

### M5. Collection artifact can report `publishable: true` beside a failed baseline

- Where: `scripts/validity-gates.ts#runCollection` (lines 686-687 vs 700, 707);
  `scripts/release.ts#writeReleaseJson` (lines 461-468 gate on `publishable`, lines 507-509 copy
  `baselineGate`).
- Live-caller chain: `scripts/release.ts#runReleaseWorkflow` -> `writeReleaseJson`.
- Effect: consumers reading the JSON verdict (rather than the exit code) see two contradictory
  verdicts; `dist/release.json` can be written with `ok: false` but `validity.publishable: true`.
- Fix: include `baselineGate.pass` in the collection `publishable`, and have `writeReleaseJson`
  require `baselineGate.pass` too.

## Low

### L1. Committed baseline seed is not named in the doc or the dashboard

- Where: `lat.md/validity-evidence.md#Baselines` (lines 9-13) does not state seed 1;
  `src/_elysia/app/src/baseline-evidence.ts#seedDigest` (lines 45-47) publishes only a SHA-256.
- Effect: a reader cannot tell which seed defines the committed operator baseline without opening
  `baselines.ts`.
- Fix: name the seed in the doc; keep the dashboard digest if seed secrecy is required.

### L2. Reference artifact carries a stale `ruleset: "standard"` label

- Where: `docs/reference/scripted-year-baseline.json` line 5; the engine now forces
  `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Effect: the evidence metadata describes a ruleset that no longer exists; the checker never
  compares the field (`scripts/check-reference-year.ts`).
- Fix: correct the field when regenerating and add it to the checker's compared fields.

### L3. `parseBaselineGateInput` accepts arbitrary hash/outcome strings and duplicates

- Where: `src/farmbench/validity/baselines.ts#parseBaselineGateInput` (lines 167-202).
- Live-caller chain: `scripts/validity-gates.ts#runCollection` (line 641);
  `scripts/baseline-emit.ts` (lines 68, 83).
- Effect: malformed claims survive parsing and are only rejected later by the rerun.
- Fix: validate `finalHash` as 64 lowercase hex, `outcome` against the published outcome set,
  and reject duplicate `(driverId, seed)` rows.

### L4. No in-season baseline observation or enabling tool

- Where: `src/farmbench/engine/observe.ts#buildObservation` has no baseline field;
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` has no baseline key;
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY` has no baseline tool.
- Effect: an agent playing the 365-day season cannot see or act on baselines; the only readout is
  the operator dashboard validity card. `get_human_baselines` is a different concept (human
  difficulty anchors).
- Fix: if baselines are meant to be agent-facing, add a read-only `get_baseline_status` tool and
  an observation alert for a failed committed baseline; otherwise state explicitly in
  `lat.md/validity-evidence.md#Baselines` that it is operator-only.

### L5. `compareBaselines` is documented but has no caller

- Where: `src/farmbench/validity/baselines.ts#compareBaselines` (lines 73-92), named in
  `lat.md/validity-evidence.md#Baselines` (line 11).
- Effect: dead helper; grep across the repo finds only the definition (`heuristicBeatsBaseline`
  is called by it and by one test).
- Fix: delete it, or use it inside `evaluateBaselineReleaseGate` instead of the duplicate loop.

### L6. `baseline-emit.ts` is unwired and no operator-baseline artifact is committed

- Where: `scripts/baseline-emit.ts` (default output `docs/reference/committed-baselines.json`,
  lines 15-21) has no `package.json` entry, and the file does not exist in `docs/reference/`.
- Effect: the only generator of committed baseline values is a manual script, and there is no
  reviewable artifact behind the in-code numbers.
- Fix: add a `baseline:emit` script, commit the generated artifact, and make
  `COMMITTED_BASELINE_GATE_INPUT` load or be checked against it.

### L7. Heuristic rerun has a one-cent tolerance and no hash identity

- Where: `src/farmbench/validity/baselines.ts#HEURISTIC_NAV_TOLERANCE_CENTS` (line 104), used in
  `recomputeHeuristicNavs` (lines 320-329); no `finalHash`/`outcome` is compared for the
  survivalist.
- Effect: one cent of nondeterminism, or a different run landing on the same rounded NAV, is
  masked.
- Fix: record and compare the survivalist `finalHash`/`outcome` exactly, keeping the tolerance
  only for the NAV field.
