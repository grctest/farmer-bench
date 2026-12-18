# V1-V9 publication gates actually gate publication

Audit of FarmBench under one narrow systems lens: whether the V1-V9 (plus V13, and
conditional V10-V12) validity gates are **exposed, reachable, functional and
correct** on the path that actually publishes a result. The audit is static: no
tests, benchmarks or season simulations were run. Compute was limited, so the
fixed-seed `--seed 1` probe requested by the prompt is replaced, as the prompt
allows, with file/symbol-level live-caller chains plus the committed seed-1
reference artifact `docs/reference/scripted-year-baseline.json`.

## Index

| Document | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation: what the agent can see about V1-V13 |
| [02-evidence-assembly.md](02-evidence-assembly.md) | Evidence assembly from a fixed-seed season |
| [03-verifier-wiring.md](03-verifier-wiring.md) | Independent verifiers into the release path |
| [04-gate-evaluation.md](04-gate-evaluation.md) | Evaluation over every gate id |
| [05-fail-closed-probe.md](05-fail-closed-probe.md) | Null verifier result: fail closed or silently pass |
| [06-release-report.md](06-release-report.md) | Aggregate release report and publish decision |
| [07-publication-attempt.md](07-publication-attempt.md) | Publishing through the public surface |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Does a fixed-seed year show publication is gated |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |

## Verdict in one paragraph

The gate *evaluator* is real and fails closed for the gates that carry verifiers
(V1, V3, V6, V7, V9, V10, V11, V13): an absent or null verifier result makes the
gate fail. But the gates do not gate publication. The artifact that is actually
published - the season report and `leaderboard.json` written by
`src/farmbench/season/cli.ts#runSeasonCli` - never receives a validity report, and
the only validity-aware publication path (`farmbench publish`) is an explicitly
documented dry run that emits no artifact. On top of that, the release
invocation of that dry run cannot succeed: the collection step can never be
publishable (V13 executed coverage is never collected, V6 evidence and verifier
count different probe sets), V8 is red by construction because of three
registered acceptance blockers, and the publish step is invoked without the
board, attempts manifest or V11/V12 evidence that its strict default requires.
V1's seed-set commitment is also not bound to the seeds of the attempt manifest,
so a tampered seed set can still pass the fairness gate.

## Severity legend

- **Critical** - a false allow: invalid results can be published, or an
  integrity check can pass on tampered input.
- **High** - a mandatory gate or the only release path cannot work, or a real
  secret/evidence exposure.
- **Medium** - a documented guarantee is weaker than claimed, or a path is
  advisory where the docs describe it as gating.
- **Low** - redundancy, exit-code/naming/doc hygiene, or an operational edge.

Counts: **2 Critical, 5 High, 12 Medium, 8 Low** (27 findings, see
[findings-and-fixes.md](findings-and-fixes.md)).

## Evidence conventions

Every finding cites a `file#symbol` pair and the live-caller chain that reaches
it, for example
`src/farmbench/cli.ts#runCli -> src/farmbench/validity/publish-gate.ts#evaluatePublicationGate -> src/farmbench/validity/gates.ts#validityReleaseReport`.
Where a committed artifact is cited (`docs/reference/scripted-year-baseline.json`,
`release-manifest.json`), the values were read from the checked-in file, not
recomputed.
