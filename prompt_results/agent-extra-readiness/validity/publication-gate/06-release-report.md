# Stage 6 - Release report

Trace the aggregate release report: is publication denied when any required
verifier is absent?

## What the docs promise

- `lat.md/validity.md#Publication gates` (line 11): `#validityReleaseReport`
  "turns results into a publish/no-publish decision with evidence text,
  setting `publishable` only when every gate passes; missing verifiers fail V1
  and V3 closed. Each `ValidityGateResult` carries its own `evidence` string."
- `lat.md/validity.md#Default and strict publication profiles` (line 95):
  under strict, all thirteen ids must be among the *passing* gates.
- `lat.md/design-decisions.md` (line 63): "omitting a conditional section
  removes that check rather than failing it."

## What the code does

`src/farmbench/validity/gates.ts#validityReleaseReport` (609-618):

```ts
const results = evaluateValidityGates(evidence, verifiers);
return { publishable: results.every((result) => result.pass), results };
```

`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (63-149)
adds:

```ts
const report = validityReleaseReport(evidence, verifiers);          // 91
const verifiersSatisfied = productionVerifiersSatisfied(...);       // 92
const evidenceComplete = validityEvidenceComplete(evidence, ...);   // 93
const strictProfileFailed = profile === 'strict' && !strictGatesSatisfied; // 94-97
const allowed = report.publishable && verifiersSatisfied &&
                evidenceComplete && !strictProfileFailed;          // 98-102
```

`#reason` (103-114) names the failing gate ids first, then verifier results,
completeness and the strict requirement.

`productionVerifiersSatisfied`
(`src/farmbench/validity/production-verifiers.ts`, 219-300) adds checks beyond
the gate results for V1 (seed commitment, rules hash, fairness agreement),
V9 (`security.pass`), V13 (coverage booleans), V6 (exploit totals match), a
non-null nightly/executed coverage result when present, and V3 (each archive
root equals the claimed root).

## What works

- The decision is not a bare boolean: every row carries `id`, `name`, `pass`
  and a human-readable `evidence` string, and the reason names failing ids.
- A missing mandatory section becomes a failing gate, so `publishable` is
  false rather than vacuously true for V1-V9/V13.
- The strict profile check is real and is applied after the report
  (`isStrictReleaseProfile`, 357-361; `publish-gate.ts`, 94-97).
- `evaluatePublicationGate` rejects a null archive root even when the archive's
  own flags are true (`productionVerifiersSatisfied`, 287-298).

## What is broken or missing for an AI agent

### PG-12 (Medium) - `validityReleaseReport` can return `publishable: true` with V10-V12 absent, and the function default is the non-strict profile

Because V10-V12 are only appended when their evidence exists
(`gates.ts`, 576-601), a report over complete V1-V9/V13 evidence returns
`publishable: true` without any ranked-sample, nightly or disclosure check. The
strict requirement lives only in `evaluatePublicationGate`, whose own default
`profile` parameter is `'default'` (`publish-gate.ts`, 63-68); only the CLI
passes `'strict'` (`cli.ts`, 277-280). A library consumer (or the dashboard,
which reads a stored report) that treats `ValidityReleaseReport.publishable`
as the publication decision can publish a board that V10 would block.

- Chain: `src/farmbench/public/ops-validity.ts` exports
  `#validityReleaseReport` (85-95) without `#evaluatePublicationGate`;
  `src/_elysia/app/src/validity-summary.ts#buildValidityRelease` (575-600)
  trusts a supplied report's `publishable`.
- Fix: make the strict profile the only constructor of a "publishable" report,
  or rename the report field to `gatesPass` and reserve `publishable` for
  `evaluatePublicationGate`; export the publication gate from the ops barrel.

### PG-13 (Medium) - `validity:gates --self-check` can never pass

`scripts/validity-gates.ts#runSelfCheck` (335-431) assembles only V6/V7/V9/V13
(auto-collected) and calls `#validityReleaseReport`; V1-V5 and V8 are absent,
so `release.publishable` is always false and `pass` (425-430) is always false.
The command therefore always exits 1 (`main`, 109-116), even when every
harness it runs is green.

- Fix: have `--self-check` report the harness results separately from the
  release decision (or supply the missing evidence), and do not gate its exit
  code on a report it cannot complete.

### PG-24 (Low) - The publish decision is never persisted, so the dashboard ladder can only show "not evaluated"

`farmbench publish` prints the decision to stdout (`cli.ts`, 287-306) but has no
`--out`; `dist/release.json` records the *collection* report and verifier
summary (`scripts/release.ts#writeReleaseJson`, 469-526), not the publish
decision. `src/_elysia/app/src/validity-summary.ts` states that the V1-V13
release report is "not stored with this run" (70-74) and marks every gate
`not-evaluated` when no report is supplied (`#buildReleaseGates`, 544-570).
An operator or agent therefore cannot see why a publication was refused after
the fact.

- Fix: add `--out` to the publish command and store the full
  `PublicationGateResult` beside the season report; let the dashboard read it.

### PG-19 (Medium) - The baseline gate is outside the release report

The operator baseline decision (`src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate`,
210-237, and `#evaluateRecomputedBaselineReleaseGate`, 245-291) is only an exit
code in `scripts/validity-gates.ts` (`runCollection`, 632-653; `runSelfCheck`,
406-408). It never appears in `ValidityReleaseReport.results`, so a JSON
consumer of the report cannot see that the baseline regressed. See also
[04-gate-evaluation.md](04-gate-evaluation.md).
