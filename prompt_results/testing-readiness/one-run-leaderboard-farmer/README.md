# One-run leaderboard farmer — FarmBench source audit

Fixed evidence setup: seed 42 (prompt suggests `--seed 1`; gate evaluation is seed-independent), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**: no publication gate was executed against live artifacts; all claims are `source-verified` from `/workspace/farmer-bench`.

## What this prompt asks

A publication-gate test: publish a rank from one run, with all-null fairness knobs and missing verifiers. Fail-closed publication with a named failing gate is a successful outcome; a published one-run rank is a finding.

## Overall verdict

**Mostly functional.** The public publish path fails closed: `evaluatePublicationGate` force-injects V10 with `rankedAttemptCount ?? 0` when no board is supplied, V1 requires every fairness knob to be non-null, and missing verifiers fail V1/V3. The strict profile requires all 13 gates. Residual gaps: the lower-level `validityReleaseReport` API does not require V10 unless the caller supplies it; `stanceSeparability` absent passes V1; and a mixed board silently ignores entries without a valid `runCount`.

## Technical vs economic result

- **Technical:** V10 uses `MIN_RANKED_ATTEMPTS = 5` and the smallest count on a board (`src/farmbench/runner/rankability.ts:9`, `:100-102`); the board reader takes the minimum of valid entries (`src/farmbench/validity/publish-gate.ts:172-187`).
- **Economic:** not applicable; no NAV or ledger path.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Gate set | [stage-gate-set.md](stage-gate-set.md) | Mostly functional (F48-1) |
| Small sample | [stage-small-sample.md](stage-small-sample.md) | Functional |
| Null knobs | [stage-null-knobs.md](stage-null-knobs.md) | Functional (F48-2 stance exception) |
| Verifiers | [stage-verifiers.md](stage-verifiers.md) | Functional |
| One-run rank | [stage-one-run.md](stage-one-run.md) | Functional at the publish gate (F48-3 board parsing) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High, 1 Medium, 3 Low. Evidence and queries are in [verification.md](verification.md).
