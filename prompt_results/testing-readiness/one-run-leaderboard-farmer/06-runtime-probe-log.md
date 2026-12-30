# Runtime probe log

All probes ran on 2026-12-29 with `bun 1.5.0` from `/workspace/farmer-bench`, importing the checked-in TypeScript modules directly. No live model provider or network call was made. Probe scripts were written under `/tmp/probe48/` and are not part of this report.

## Probe A — `evaluateValidityGates` / `validityReleaseReport` / `rankability`

Script: `/tmp/probe48/probe-gates.ts`

```
MIN_RANKED_ATTEMPTS = 5
isSmallRankedSample: 0→true, 1→true, 4→true, 5→false, 6→false
isRankable({outcome:'completed'}) = true
isRankable({outcome:'agent_failure'}) = false

V10 (matching recompute):
  1 → pass=false  "rankedAttempts=1; minimum=5; smallRankedSample=true; recomputed=match"
  2 → pass=false
  4 → pass=false
  5 → pass=true   "rankedAttempts=5; minimum=5; smallRankedSample=false; recomputed=match"
  6 → pass=true
V10 (no verifier)   → pass=false, "…recomputed=verifier missing"
V10 (claim 5, recompute 1) → pass=false, "…recomputed=mismatch"

V1 with all five knobs null, verifiers matching:
  pass=false, "…runKnobsPinned=false…"
V1 with no verifiers:
  pass=false, "commitmentVerified=false (verifier missing); rulesBound=false (verifier present);
               scoringBound=false (verifier present); fairness=verifier missing; runKnobsPinned=false"

validityReleaseReport({}, {}):
  publishable=false; results=[V1,V2,V3,V4,V5,V6,V7,V8,V9,V13] all pass=false
validityEvidenceComplete({}, {}) = false
```

## Probe B — `evaluatePublicationGate` with boards

Script: `/tmp/probe48/probe-publication.ts` (files under `/tmp/probe48/files/`)

| Input | `allowed` | `rankedAttemptCount` | V10 |
|---|---|---|---|
| evidence `{}` + one-run board (`runCount:1`, 1 run) | false | 1 | `pass:false`, `rankedAttempts=0; minimum=5; smallRankedSample=true; recomputed=mismatch` |
| evidence `{}` + mixed board (`runCount:10` and `runCount:1`) | false | 1 | `pass:false`, `rankedAttempts=0; … recomputed=mismatch` |
| evidence `{}` + five-run board | false | 5 | `pass:false` (evidence count defaults to 0) |
| evidence `{v10:{rankedAttemptCount:5}}` + one-run board | false | 1 | `pass:false`, `rankedAttempts=5; smallRankedSample=false; recomputed=mismatch` |
| evidence `{}` + 1 rankable attempt manifest | false | n/a | `rankedAttempts=0; … recomputed=mismatch` |
| evidence `{}` + 5 rankable attempt manifest | false | n/a | `rankedAttempts=0; … recomputed=mismatch` |
| evidence `{v10:{rankedAttemptCount:5}}` + 1 attempt manifest | false | n/a | `rankedAttempts=5; … recomputed=mismatch` |
| evidence `{}` only | false | n/a | `rankedAttempts=0; … recomputed=unavailable` |
| board `runCount:10` with 1 run row | rejected | — | `TypeError: board entry runCount disagrees with its runs array` |

In every case `reason` was `gates failed: V1,V2,V3,V4,V5,V6,V7,V8,V9,V13,V10,V11` and `evidenceComplete` was `false`.

## Probe C — board parser edge cases

Script: `/tmp/probe48/probe-board-edge.ts`; evidence `{v10:{rankedAttemptCount:10}}`

| Board | `rankedAttemptCount` | V10 |
|---|---|---|
| `[{runCount:10, runs:10}, null]` | 10 | `pass:true` (null entry skipped at `publish-gate.ts:403`) |
| `[{runCount:10, runs:10}, "one-run"]` | 10 | `pass:true` |
| `[{runCount:10}]` (no `runs`) | 10 | `pass:true` |
| ten duplicate `runId` rows | 10 | `pass:true` |

## Probe D — production V1 hash regimes

Script: `/tmp/probe48/probe-v1-production.ts`

```
commitSeasonSeed('season-seed-1') = 322f50b58e54e978f07fcbd8f3c9b6a45b7649b17d4da8ae892620d0127bbcd7
fairnessRecomputationFromAttempts seedSetHash = 23828954eecb42bd7c505f53b6c9d8cf91651ab34bf1ab69ebd5fc6231781fe7
differ = true

V1 with evidence.committedSeedSetHash = commitment:
  pass=false, "commitmentVerified=true; rulesBound=true; scoringBound=true; fairness=mismatch; runKnobsPinned=true"
V1 with evidence.committedSeedSetHash = recomputed seed-set hash:
  pass=false, "commitmentVerified=false; rulesBound=true; scoringBound=true; fairness=match; runKnobsPinned=true"
```

## Probe E — capability enforcement

Script: `/tmp/probe48/probe-misc.ts`

```
capabilityEnforcementReport({})                          → declaredToolsOnly=false, pass=false
capabilityEnforcementReport({declaredTools, exposedTools: undefined}) → declaredToolsOnly=false, pass=false
capabilityEnforcementReport({declaredTools:533 names, exposedTools:533 names}) → declaredToolsOnly=true,
                                                               forbidden=[], exposedSecrets=[], pass=true
isStrictReleaseProfile(['V1']) = false  (STRICT_RELEASE_GATE_IDS = V1..V13)
```

## Probe F — existing unit test

```
$ bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts
(fail) mandatory gates fail closed > V1 binds inspection probability to the run manifests
  Expected: true, Received: false            (tests/unit/validity/mandatory-gates-fail-closed.test.ts:87)
(fail) mandatory gates fail closed > an unchanged green season fails only the blocked calibration gate
  expected ['V8'], received ['V1','V5','V8'] (tests/unit/validity/mandatory-gates-fail-closed.test.ts:185)
(pass) a mandatory gate without its verifier blocks publication
```

The V1 failure is consistent with Probe D (the seed commitment and the fairness seed-set hash differ). The V5 entry is out of this prompt's scope (it belongs to reference-artifact parity).
