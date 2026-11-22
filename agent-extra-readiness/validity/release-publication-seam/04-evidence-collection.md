# Stage 4 — Evidence collection

`collectSeasonEvidence` is published, documented, and **uncalled**. Its default dominance seed count is 2, which V7 rejects, and its `pass` field does not evaluate V7 at all.

## Code

`src/farmbench/season/reports.ts#collectSeasonEvidence:268-289`:

```ts
export async function collectSeasonEvidence(
  attempts, dominanceSeeds = 2,            // :275
): Promise<SeasonValidityEvidence> {
  const archives = await checkSeasonAttemptArchives(attempts);
  const exploits = collectExploitSuiteEvidence();
  const dominance = collectDominanceEvidence(dominanceSeeds);  // :279
  return {
    archives, exploits, dominance,
    pass:
      archives.pass &&
      exploits.confirmedScoreBreaking === 0 &&
      !dominance.obviousRiskFreeDominant,   // :284-287 — seeds count is absent
  };
}
```

`SeasonValidityEvidence` (`reports.ts:255-260`) contains only `archives`, `exploits`, `dominance`, `pass`. There is **no V1–V9 status**, no `ValidityReleaseReport`, and no `publishable` field.

`checkSeasonAttemptArchives` (`reports.ts:223-252`) does verify archive checksums via `collectArchiveEvidence` and requires all three row flags, so the archive portion is real — its only live caller is `collectSeasonEvidence:277`.

## Live-caller evidence

Repo-wide grep for `collectSeasonEvidence` finds **only the declaration** at `reports.ts:268` (plus the public barrel export in `src/farmbench/public/ops-season.ts`). No caller in `season/cli.ts`, no caller in `scripts/release.ts`, no caller in any tool handler. This is a published helper with no live caller — it cannot collect evidence for any real season.

By contrast, the gate evaluator's real callers are elsewhere (see `06-gate-call-check.md`): `scripts/validity-gates.ts:105,175,293` and `src/farmbench/validity/evidence.ts:81,89`.

## Probe result

Probe `P4`: `collectSeasonEvidence([])` returned
`{"archives":{"pass":false,...},"exploits":{...},"dominance":{"strategies":23,"seeds":2,"obviousRiskFreeDominant":false},"pass":false}` and the result keys were exactly `["archives","exploits","dominance","pass"]`. Calling `collectSeasonEvidence([], 2)` produced the same thin `seeds:2` dominance. The `pass:false` here is caused only by the empty archive set; the expression at `:284-287` would return `true` with a passing archive even though V7 requires `seeds >= 4`.

## Works

- Archive checks are real (`collectArchiveEvidence` re-verifies `verifyRunArchiveManifest`; see `src/farmbench/validity/evidence.ts:148-189`).
- Exploit-suite evidence is real and deterministic (`collectExploitSuiteEvidence`).

## Broken / missing

- Default `dominanceSeeds = 2` contradicts `evaluateDominance` (`src/farmbench/validity/gates.ts:424-427`: `strategies >= 4 && seeds >= 4 && !obviousRiskFreeDominant`). The comment at `gates.ts:418` claims "matching the collector default" — it does not.
- The hand-rolled `pass` omits V7's seed minimum and every other gate, so it can be true for evidence that `validityReleaseReport` would reject.
- No production path calls `collectSeasonEvidence`, so even this weak evidence is never assembled.

## Fix

Change the default to `dominanceSeeds = 4` (or require an explicit value), replace `SeasonValidityEvidence.pass` with `validityReleaseReport(buildValidityEvidence(...))`, and call `collectSeasonEvidence` from `runSeasonCli` before `writeSeasonReport`. Add a regression test asserting `collectSeasonEvidence` defaults to ≥4 seeds and that its `pass` mirrors `validityReleaseReport.publishable`.
