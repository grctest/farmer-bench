# Stage 8 - Evidence and settlement

**Question:** does an incomplete bundle produce an observable publication block, or is it
advisory?

## What the docs promise

`lat.md/validity.md` § *Publication gates*: `validityReleaseReport` turns results into a
publish/no-publish decision, and a no-publish decision names the failing gate and observed
numbers instead of a bare boolean. § *Publication and validity*: `evaluatePublicationGate`
refuses to publish without real verifiers.

## What the code actually does

- `scripts/validity-gates.ts#runCollection`: writes the full artifact (`report`,
  `verifierResults`, `missing`, `publishable`, ...) before returning 1 when not publishable
  (validity-gates.ts:688-708).
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`: returns `allowed`,
  `reason`, `report`, `verifierResults`, `evidenceComplete` and the advisory fields
  (publish-gate.ts:127-148). The CLI prints the decision and exits 2 for `publish`, 1 for
  `validity` (cli.ts:287-293).
- `scripts/release.ts#runReleaseWorkflow`: the collection step's nonzero exit blocks the
  release; `dist/release.json` is written only when the collection is publishable
  (release.ts:458-468).

## Live-caller chain

`runReleaseWorkflow` → `validity-gates --collect` → exit 1 (C1/C2) → release loop breaks with
`blockedBy: 'validity-gates'` (release.ts:291-302). Independently, `farmbench publish` →
`evaluatePublicationGate` → `allowed: false` with a reason naming failing ids.

## What works

- **I4 (Info):** the block is observable, not advisory. The collection exits nonzero and
  still emits the artifact; `farmbench publish` refuses with a reason such as
  `gates failed: V10,V13` or `strict profile requires all 13 gates present and passing`
  (publish-gate.ts:103-114). The exit codes are distinct (2 for publish refusal, 1 for
  validity block, cli.ts:287-293).
- Verifier results are published alongside the gates, so a mismatch between claimed and
  recomputed evidence is visible in the JSON (`production.results`,
  production-verifiers.ts:156-168).

## What is broken or missing for an AI agent

- **Advisory-only records:** `missing` (M1) and `coveragePass` are written to the
  collection artifact but never feed `publishable`; `baselineGate` affects the process
  exit code but not the artifact's `publishable` field (validity-gates.ts:686-708). An agent
  reading the artifact can see `publishable: true` while the command exited 1 for the
  baseline.
- **No persisted block evidence:** when the release is blocked, `dist/release.json` is not
  written (release.ts:458-468), so the gate ids and reasons are lost outside console
  output. `release-manifest.json` has no `lastSuccessfulRelease`, so no successful release
  has ever been pinned in this checkout.
- **The block cannot be attributed to a missing section:** because V6 and V13 always fail
  (C1, C2), the denial reason never distinguishes a genuinely partial bundle from a
  complete one.
- **Dashboard settlement:** the run report's completeness view is built with no release
  report and hardcodes `releaseConsults: true` (validity-summary.ts:468-521; routes/runs.ts:
  143-196), so the operator cannot observe the actual publication block there (M8).
- **No season-derived settlement for V5:** the only gate tied to the 365-day season is
  satisfied by three self-declared scalars, and `viable` has no producer (H3).

## Fixes

- Persist a release artifact for blocked runs containing `blockedBy`, `missing` and the
  gate evidence strings.
- Make every advisory record either decision-bearing or explicitly labelled advisory in
  the schema.
- Attach the real release report to the run/dashboard view.
- Add a V5 producer and a verifier so season evidence settles the feasibility gate
  (H2, H3).

## Verdict

Observable block: yes. Correct and attributable settlement: partially - the artifact is
written, but blocked evidence is not persisted, advisory fields can disagree with the exit
code, and the permanent V6/V13 failures make the block non-diagnostic.
