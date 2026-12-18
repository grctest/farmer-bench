# Rankability and minimum-sample audit

Prompt: `prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md`
Repo: `/workspace/farmer-bench`
Lens: only rankable outcomes enter leaderboards, and small samples cannot be
published as strong results.
Date: 2026-12-17

## Method

Static audit. Per the operator constraints, no test suite, benchmark or
365-day season was executed. Evidence is a file/symbol pair plus its live
caller chain, or a documented absence of one (grep over `src/`). The
fixed-seed `--seed 1` probe the prompt allows was replaced by that static
chain form, which the prompt explicitly permits. The only committed runtime
artifact cited is `docs/reference/scripted-year-baseline.json`, which is
read, not regenerated.

Reading scope: every non-test `lat.md` doc file (not `plans/`, `deferred/`,
`tests/`, `.cache/`) plus root `README.md`. Source and test files were read
only to trace the claims.

## Documents

| # | Stage | File |
|---|-------|------|
| 1 | Orientation: rankable outcomes and the minimum ranked sample | `01-orientation.md` |
| 2 | Outcome classification through the exposed helpers | `02-outcome-classification.md` |
| 3 | Exclusion check: excluded, not merely flagged | `03-exclusion-check.md` |
| 4 | Failed-attempt handling and same-seed replacement | `04-failed-attempt-handling.md` |
| 5 | Leaderboard build consumes only rankable outcomes | `05-leaderboard-build.md` |
| 6 | Small-sample probe: block or annotation? | `06-small-sample-probe.md` |
| 7 | Strong-claim check for a small sample | `07-strong-claim-check.md` |
| 8 | Evidence and settlement over a 365-day year | `08-evidence-and-settlement.md` |

All findings, their live-caller chains and file/symbol-level fixes are
collected in `findings-and-fixes.md`.

## Finding counts

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 4 |
| Medium | 8 |
| Low | 7 |

## Headline conclusions

- The rankability predicate itself is real and is used by manifests,
  season reports, orchestration medians, the human baseline and the
  dashboard: `RANKABLE_OUTCOMES` only admits `completed`/`bankrupt`, and a
  failure class always excludes.
- The *hard* minimum-sample gate exists in two places only: `buildLeaderboard`
  with `{ publication: true }` and validity gate V10. The default
  `buildLeaderboard` call, the `leaderboard` CLI and the dashboard all
  annotate `smallSample` instead of blocking, and the web client never renders
  the flag.
- The harness-failure replacement path is documented as a close-time
  requirement but is not wired in the shipped season path:
  `replaceHarnessFailedAttempt` has no production caller and
  `assertSeasonCloseable` only runs when `archiveContentReader` is supplied,
  which the CLI never does.
- V2's same-seed replacement check keys on `outcome.status`, while a real
  harness failure is recorded as `outcome: agent_failure` +
  `failureClass: harness_error`; the gate therefore cannot see the case it is
  meant to enforce.
- V10's "independent" recount is performed on the same caller-supplied
  `--board` file that supplies the submitted count, and that file is not bound
  to the season manifest.
