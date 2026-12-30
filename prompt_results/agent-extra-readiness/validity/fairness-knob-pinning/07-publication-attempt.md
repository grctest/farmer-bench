# 07 — Publication attempt

## Question

Try to publish the incomplete evidence through the public tool surface; is it withheld?

## Public surface used

- CLI: `bun src/farmbench/cli.ts publish <evidence.json> [--season-seed] [--attempts] [--profile]`
  routed by `src/farmbench/cli.ts#runCli` (line 276) to
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (line 86).
- CLI: `bun src/farmbench/cli.ts validity <evidence.json>` — same gate, reports the report.
- Season path: `src/farmbench/season/cli.ts` writes `validity.json` and withholds the leaderboard when `!release.publishable` (lines 368-388).

## Attempt A — missing V1 fairness section

```
$ bun src/farmbench/cli.ts publish \
    probes/evidence-missing-v1.json \
    --season-seed 1 --attempts probes/attempts-seed1.json --profile default
publish refused: gates failed: V1,V2,V3,V4,V5,V6,V7,V8,V9,V13,V10,V11
$ echo $?
1
```

JSON decision: `allowed: false`, `evidenceComplete: false`, V1 `pass: false`, evidence
`required evidence was not supplied`.

**Withheld: yes.** A missing fairness section is a refusal, not a warning.

## Attempt B — complete V1 with a production-consistent commitment

```
$ bun src/farmbench/cli.ts validity \
    probes/evidence-committed-seedset.json \
    --season-seed 1 --attempts probes/attempts-seed1.json --profile default
validity blocked: gates failed: V1,V2,V3,V4,V5,V6,V7,V8,V9,V13,V10,V11
$ echo $?
1
```

V1 evidence:

```
commitment present=true; commitmentVerified=true (verifier present);
rulesBound=true (verifier present); scoringBound=true (verifier present);
fairness=mismatch; models=1; runKnobsPinned=true; mismatches=none;
stanceSeparable=true
```

`allowed` is still `false` even though the V1 evidence is internally consistent, because the two seed-set comparisons disagree (finding F1). **No CLI evidence file can make V1 pass.**

## Is an artifact actually withheld?

- Yes at the decision level: `allowed:false`, exit 1.
- `farmbench publish` is always a dry run even on success (`emitted:false`, `src/farmbench/cli.ts:319-324`); the real leaderboard write is `writeLeaderboardStrict` in `src/farmbench/season/cli.ts`, which is skipped when `release.publishable` is false.
- `scripts/release.ts` also refuses a release when collection is not publishable.

## Blockers beyond fairness

- V8 stays red on three open `CALIBRATION_ACCEPTANCE_BLOCKERS` (`CALIBRATION_ACCEPTANCE_BLOCKERS`), so publication is blocked for every run regardless of fairness.
- `farmbench season --provider mock --days 3` on a fresh data dir fails before the gate with `ENOENT ... /results` from `loadRunResultRecords` (`src/farmbench/runner/results.ts:997`), and the season path builds `createProductionVerifiers` without `attempts` (`src/farmbench/season/cli.ts:317-322`), so its `verifyFairness` is always null.

## Fixes

- Fix F1 first; until then a complete fairness record cannot be published.
- Pass `attempts: fairnessAttemptsFromManifest(...)` into the season path's `createProductionVerifiers`.
- Make `loadRunResultRecords` tolerate a missing `results` directory (empty list) instead of throwing on a fresh data dir.

## Status

- Evidence class: `runtime-probed` (CLI exit codes and report JSON) + `source-verified`
- Outcome: incomplete evidence withheld; complete evidence also withheld because V1 is unsatisfiable

