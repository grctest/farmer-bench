# Stage 6 - Trust probe

## Probe design

Supply a favorable NAV/finalHash with **no rerun artifact** and see whether the system accepts it
as truth. Static equivalent of the `--seed 1` probe (the full probe is a 365-day rerun, excluded by
the compute constraint): trace each consumer of the supplied values.

## Results

### Operator baseline file

1. `src/farmbench/validity/baselines.ts#parseBaselineGateInput` accepts a fabricated file:
   any finite `navCents`, any string `finalHash`/`outcome` (lines 167-192).
2. `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate` (lines 210-237) would accept
   it: it only checks `heuristicNav > baseline.navCents` and never reruns. It is **not** exported
   on the public surface (`src/farmbench/public/ops-validity.ts`, lines 12-16) and its only live
   caller is the recomputing gate itself (line 281).
3. `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` **rejects** it:
   the rerun mismatch (lines 265-277) forces `pass: false`.

So the no-rerun acceptance path exists but is not reachable from a live entry point - except
through one hole:

### Injectable heuristic recompute - **H3**

`RecomputedBaselineOptions.recomputeSurvivalistNav` (lines 94-101) lets any caller of the public
`evaluateRecomputedBaselineReleaseGate` replace the survivalist rerun (lines 308-315). The return
value is a bare number; it is not compared with a hash or outcome. A caller can therefore pass a
function returning an arbitrarily high NAV and a matching `survivalistNavBySeed`, and the
beatability check passes while the operator rows still rerun.

Live-caller chain: `evaluateRecomputedBaselineReleaseGate` is exported by
`src/farmbench/public/ops-validity.ts` (line 14) and pinned in `src/farmbench/api-manifest.json`
(line 549); the test `tests/unit/validity/recompute.test.ts` (lines 315-375) demonstrates the
injection and asserts `honest.pass === true` with an injected function that returns
`measured.navCents + 1_000_000` (lines 327-336). No release caller passes the option, so the
release itself is not currently weakened, but the published API permits the bypass.

### V5 reference policy - **C1**

`src/farmbench/validity/gates.ts#evaluateReference` (lines 933-946) passes when

```
reference.ticks === REFERENCE_TICKS && Number.isFinite(reference.navCents) && reference.viable
```

`ReferencePolicyEvidence` (lines 175-179) has only `ticks`, `navCents`, `viable`. `v5` is
caller-supplied through `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` (line 355) and
`evaluateValidityGates` (lines 539-540). A favorable fabricated policy
(`{ ticks: 1460, navCents: <any large finite number>, viable: true }`) passes with no rerun. The
tests do exactly that: `tests/unit/validity/release-verifiers.test.ts` (line 70) and
`tests/unit/validity/mandatory-gates-fail-closed.test.ts` (line 154) use
`v5: { ticks: 1460, navCents: 21_840_453, viable: true }`, a NAV with no recomputation.

`ValidityVerifiers` (`gates.ts`, lines 131-162) has no `verifyReference` hook, so unlike V1/V3/V9/V13
V5 has no independent verifier. The helper that would compare the committed reference artifact
field by field, `src/farmbench/validity/reference-sample.ts#resolveReferenceSampleGate` (lines
143-181), is called only by tests, and the public attestation
`collectPartialReferenceEvidence` (lines 183-254) has no caller at all (see
[08-evidence-and-settlement.md](08-evidence-and-settlement.md)).

Live-caller chain for C1: `ValidityEvidence.v5` -> `evaluateValidityGates` ->
`validityReleaseReport` -> `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
(lines 91-102) -> `src/farmbench/cli.ts#runCli` publish/validity route (lines 275-314).

## Verdict

The baseline recompute itself survives the trust probe (supplied NAV/hash are not trusted), but
two supplied-claim paths do not: the injectable heuristic function and V5's unverified reference
policy. The dashboard is honest about the first family - it never displays a match
(`src/_elysia/app/src/baseline-evidence.ts`, lines 100-135).

## Fixes

- **H3**: remove `recomputeSurvivalistNav` from the public signature (make it a test-only
  wrapper), or require it to return `{ navCents, finalHash, outcome }` and compare all three.
- **C1**: add `verifyReference` to `ValidityVerifiers`, implemented from the committed
  `docs/reference/scripted-year-baseline.json` (or from `collectPartialReferenceEvidence`), and
  make V5 fail closed when it is absent - matching the V1/V3/V9/V13 pattern.
