# Stage 5 - Fail-closed probe with a null verifier result

Prompt question: with a null verifier result, does the gate fail closed or
silently pass? The prompt flags a suspected dead/advisory seam:
`validityReleaseReport` evaluates without verifiers, so a null verifier result
may not fail closed.

## Method

I traced every verifier lookup in
`src/farmbench/validity/gates.ts#evaluateValidityGates` and each gate's
evaluation function, then checked what a `null` return does. No probe was run;
this is a static trace with the exact comparison terms.

## Result: the suspected seam does not hold at the gate level

Every verifier-backed gate fails when its verifier is absent or returns
`null`:

| Gate | Null-verifier behaviour | Code |
| --- | --- | --- |
| V1 | `commitmentVerified`, `rulesBound`, `scoringBound` and `fairnessVerified` all require a non-null recompute | `#evaluateFairness`, 741-747, 760-828 |
| V3 | every archive is treated as failed when `verifyArchive` is undefined, and a `null` result fails | `#evaluateArchives`, 895-904 |
| V6 | `verified` requires `recomputed !== null` | `#evaluateExploits`, 957-967 |
| V7 | `verified` requires `recomputed !== null` | `#evaluateDominance`, 989-996 |
| V9 | `verified` requires `recomputed !== null && clean(recomputed)` | `#evaluateSecurity`, 1088-1090 |
| V10 | `verified` requires a safe-integer `recomputed` equal to the count | `#evaluateRankedSample`, 632-639 |
| V11 | `verified` requires `recomputed !== null` plus matching counts | `#evaluateNightly`, 655-663 |
| V12 (profile) | with a profile and no `verifyProfileParity`, `profilePass` is false | `#evaluateDisclosure`, 693-705 |
| V13 | `verified` and `executedVerified` both require non-null results | `#evaluateCoverage`, 1103-1122 |

`#evaluateValidityGates(evidence, verifiers = {})` has an empty default
(478-481), but with no verifiers the mandatory gates still fail: V1, V3, V6,
V7, V9 and V13 all fail closed, and V8 remains red (see PG-05). The repository's
own unit fixture encodes that expectation
(`tests/unit/validity/release-verifiers.test.ts`, 135-152: with `{}` the
failing ids are `V1, V3, V6, V7, V8, V9, V13, V10`).

## Where the fail-closed property is weaker

### PG-04 (Critical) - V1 seed-set binding (see [03-verifier-wiring.md](03-verifier-wiring.md))

The verifier is present and returns a non-null value, but the value is never
compared to the manifest-derived model seed set. A null verifier fails; a
*wrong* verifier value of the right shape can still pass. This is the
"advisory seam" the prompt suspected, in a different place than expected.

### PG-10 (Medium) - Absent `stanceSeparability` passes V1

`#evaluateFairness` treats an absent report as separable
(`stanceSeparability === undefined || stanceSeparability.separable === true`,
782-783), so omitting the evidence is a pass, not a fail. The producer
`src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` (508) has no
release caller. This is a genuine fail-open default and contradicts the
evidence-over-claims rule in `lat.md/design-decisions.md`.

- Fix: make the absent case fail on the release path (default `false`, or
  require the report when `models.length > 1`).

### PG-07 (Medium) / PG-08 (Medium) - Gates with no verifier at all

V2 (837-878), V4 (916-930), V5 (932-946) and V8 (1008-1069) accept
self-attested evidence with no independent recomputation hook. V12's seed is
supplied by the same evidence it verifies, and an empty artifact list scans
clean (see [02-evidence-assembly.md](02-evidence-assembly.md)).
These are not "null verifier silently passes"; they are "there is no verifier
to be null".

### PG-11 (Medium) - V10's verifier result is tautological

The verifier is `() => rankedAttemptCount ?? null` and the evidence is the same
value when the file does not supply one
(`src/farmbench/validity/publish-gate.ts`, 87-90, 172-183). It cannot disagree,
so it adds no independence (see [04-gate-evaluation.md](04-gate-evaluation.md)).
