# Stage 8 - Evidence and settlement

## Contract (docs)

`lat.md/validity-evidence.md#Baselines` (lines 11-13): the committed scripted-year artifact is
reproducibility evidence; the release gate requires evidence, and the partial reference
attestation "attests the committed reference artifact without claiming completeness" and
"resolves the V5 verdict field by field". `lat.md/design-decisions.md#Evidence over claims` (lines
57-65) says publication requires collected artifacts, not prose assertions, and that a missing
section fails closed.

## What the code shows

### Operator baseline

- No rerun artifact is persisted with a run. The dashboard card
  `src/_elysia/app/src/baseline-evidence.ts#buildBaselineEvidence` (lines 118-135) always returns
  `state: 'not-recomputed'`, `gate: 'fail-closed'`, `rerun.state: 'not-reported'`; its docstring
  says so explicitly (lines 1-9, 29-43). It is served on every run detail page through
  `src/_elysia/app/src/routes/runs.ts#validitySummaryFor` -> `buildValiditySummary` (line 538) and
  `releaseReady` ignores it (`src/_elysia/app/src/validity-summary.ts`, line 535).
- The only persisted verdict is `baselineGate` inside `dist/release.json`
  (`scripts/release.ts#writeReleaseJson`, lines 495-510) and the collection artifact - both
  release outputs, not run evidence, and `dist/` is not a run archive.
- The dashboard never shows a recomputed NAV or hash; the test
  `src/_elysia/app/tests/baseline-evidence.test.ts` (lines 20-84) pins `not-recomputed` for every
  field.

### Scripted-year baseline

- `docs/reference/scripted-year-baseline.json` is committed evidence: 3 attempts, 120 lens
  counterfactuals (all seed 3, all `pass: true`, all positive deltas), mechanic scenarios/bands.
  Each attempt's `profitCents` equals terminal minus opening NAV (e.g. 12,064,668 - 35,110,638 =
  -23,045,970).
- It is **not** a validity gate. Its verifier is `scripts/check-reference-year.ts`, wired as
  `reference:check` (`package.json`, line 34) and in the release sequence
  (`scripts/release.ts#RELEASE_COMMANDS`, line 184). V5 does not read it.
- The verifier currently fails on prose: `scripts/check-reference-year.ts` (lines 240-257)
  requires the root `README.md` to contain `seeds 1–3: <profits> cents`. `README.md` contains no
  such line (grep for `seeds` / `cents` finds only the scoring paragraph on line 23), while
  `lat.md/validity-evidence.md` does contain the matching profit text. **H4**: `reference:check`,
  and therefore `bun run check` (package.json, line 15) and the release workflow, fail on a
  documentation drift independent of the simulation.
- The artifact still declares `"ruleset": "standard"` (line 5) although every run is
  `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`), and the checker never
  compares that field - **L2**.

### V5 and the partial reference attestation

- V5 trusts supplied `{ticks, navCents, viable}` (see [06-trust-probe.md](06-trust-probe.md),
  **C1**). The attestation that could settle it,
  `src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence` (lines 183-254),
  is exported by `src/farmbench/public/ops-validity.ts` (lines 104-109) and pinned in
  `src/farmbench/api-manifest.json` (line 413), but has no caller anywhere - not in `src/`,
  `scripts/` or `tests/`. `resolveReferenceSampleGate` (lines 143-181) is not on the public
  surface and is only called by tests. **M2**.
- The attestation itself is honest: it is `coverage: 'partial'`, `complete: false`,
  `ranked: false` (lines 45-59) and the gate verdict is `pass`/`fail`/`not-evaluated`, never null.

### Settlement

A fixed-seed 365-day year is meaningful evidence here: all three reference attempts are
`profitable: false` with reconciled NAVs, and the doc states the same numbers. There is no
settlement of a baseline NAV into farm cash; the baseline is a validity fixture, so "settlement"
for this lens is the release verdict, which - per the above - is either absent from the
publication decision or guaranteed to fail.

## Verdict

**Supplied evidence remains authoritative for V5 and for the dashboard; baseline recomputation is not observable in run evidence.** The only committed baseline artifact is verified by a script whose prose check fails, and the in-src attestation is dead code.

## Findings

- **C1** (Critical): V5 trusts a supplied reference NAV; no verifier.
- **H4** (High): README prose drift makes `reference:check` fail.
- **M1** (Medium): no persisted baseline evidence; dashboard is a constant `not-recomputed`.
- **M2** (Medium): `collectPartialReferenceEvidence` is publicly exported and documented but
  has no caller.
- **L2** (Low): committed reference artifact carries a stale `ruleset: "standard"` label.
- **L4** (Low): no in-season baseline observation or tool.

## Fix

1. Wire `collectPartialReferenceEvidence` into a `verifyReference` verifier for V5 (see C1), or
   delete it from `ops-validity.ts`/the manifest if V5 is meant to stay self-attested.
2. Update the README profit line (or remove the README check) so `reference:check` can pass.
3. Persist the baseline gate verdict with the run validity evidence (for example a
   `baselineGate` row in `ValidityEvidence`) so the dashboard can show a real recompute instead
   of a constant.
4. Regenerate the reference artifact after the `ruleset` field is corrected, or delete the field
   if it is not part of the evidence contract.
