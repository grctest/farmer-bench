# Stage 4 - Completeness check

**Question:** does `validityEvidenceComplete` require both all mandatory sections and all
passing?

## What the docs promise

`lat.md/validity-evidence.md` § *Automated evidence assembly*: "validityEvidenceComplete
therefore requires a publishable report with every mandatory gate id present by default;
an explicit `requireAllGates: false` restores the legacy nine-result check".
`lat.md/validity.md` § *Default and strict publication profiles*: the default profile
requires `report.publishable`, satisfied verifiers and complete evidence; strict
additionally requires V1-V13 among the passing gates.

## What the code actually does

`src/farmbench/validity/evidence.ts#validityEvidenceComplete` (evidence.ts:417-426):

1. `report = validityReleaseReport(evidence, verifiers)`; false unless `publishable`.
2. `requireAllGates` default true: `missingMandatoryGateIds(presentGateIds(evidence))`
   must be empty. `presentGateIds` (evidence.ts:397-414) checks section presence for
   V1-V13, with `nightly` mapped to V11 and `disclosure` to V12.
3. `requireAllGates: false`: returns `report.results.length >= 9`.

`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (publish-gate.ts:63-149)
is the only production caller: `evidenceComplete = validityEvidenceComplete(evidence,
verifiers)` (line 93), `strictGatesSatisfied = isStrictReleaseProfile(passing ids)`
(lines 94-96), and `allowed = report.publishable && verifiersSatisfied && evidenceComplete
&& !strictProfileFailed` (lines 98-102).

## Live-caller chain

`src/farmbench/cli.ts#runCli` validity/publish route (cli.ts:275-314) →
`evaluatePublicationGate(args, environment, profile)` → `validityEvidenceComplete` →
`validityReleaseReport` → `evaluateValidityGates`. The public facet re-exports
`validityEvidenceComplete` (`public/ops-validity.ts:48-55`).

## What works

- Default mode does exactly what the docs say: publishable report plus every mandatory id
  present. Because `evaluateValidityGates` emits V13 even when absent, the presence check
  is what catches a V13 that passed only through the executed-coverage verifier while its
  evidence section is missing (gates.ts:501-507, 1098-1129).
- Strict mode is applied by `evaluatePublicationGate` when the CLI passes `strict`
  (which is the default: `requestedProfile === 'default' ? 'default' : 'strict'`,
  cli.ts:277-280).

## What is broken or missing for an AI agent

- **H1 (High):** the collection path does not use this policy. `runCollection` computes
  `publishable = report.publishable && verifiersSatisfied && performanceParity.pass`
  (validity-gates.ts:686-687) and never calls `validityEvidenceComplete` or
  `isStrictReleaseProfile`. Two implementations of one policy can disagree; the release
  record trusts the collection one (release.ts:304-313).
- **M4 (Medium):** `requireAllGates: false` is vacuous - `evaluateValidityGates` always
  returns at least ten results (V1-V9 + V13), so the branch is just `report.publishable`
  and can report complete with `evidence.v13` absent.
- **M7 (Medium):** `evaluatePublicationGate` always injects `v10` before checking
  completeness (publish-gate.ts:172-183), so the documented conditional V10 is de facto
  mandatory even in the default profile; without `--board` the V10 verifier returns null
  and V10 fails (gates.ts:625-641).
- **L1 (Low):** the mandatory set itself is private in `gates.ts` (325-336) and only
  recoverable through `missingMandatoryGateIds([])`.

## Fixes

- Make `runCollection` call the same completeness function (and profile check) as the
  publication gate, and use its verdict for `publishable` (H1).
- Remove or rename the legacy mode (M4).
- Inject V10 only when ranking evidence is supplied, and keep strict requiring it (M7).

## Verdict

Default and strict completeness work inside the publication gate. The collection path uses
a parallel policy, and the legacy switch is a public trap.
