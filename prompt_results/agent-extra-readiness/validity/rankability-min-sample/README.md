# Rankability and minimum-sample farmer — readiness audit (re-run against current source)

**Verdict:** **PARTIAL — exclusion and CLI/publish small-sample blocking are live; the automated gate artifact still omits V10.** 5 open findings (1 High, 2 Medium, 2 Low); 4 stale claims resolved.

**Lens:** only rankable outcomes enter leaderboards and small samples cannot be published as strong results

This folder fully replaces an earlier stale audit. Every claimed gap was re-verified against the current `src/`, `scripts/` and `lat.md/` trees on the audit date; findings that were fixed since the earlier run are recorded as resolved, not repeated as open defects. Evidence labels: **[S] source-verified** (direct read plus caller chain), **[R] runtime-probed** (fixed-seed dispatcher/script/helper probe), **[A] committed/generated artifact**. Probe outputs live in `/tmp/opencode/fb023/` (`selfcheck.json`, `selfcheck-nobase.json`, `collect.json`, `nightly.json`, `probe.json`).

No source file, test, config, `lat.md` doc, prompt, or golden/reference artifact was changed by this audit; only the ten documents in this folder were rewritten.

## Design references consulted

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.

## Stage documents

- `01-orientation.md` — Orientation — does the agent see rankable outcomes and the minimum?
- `02-outcome-classification.md` — Outcome classification — are `--seed 1` outcomes classified by the exposed helper?
- `03-exclusion-check.md` — Exclusion check — does exclusion remove or only label?
- `04-failed-attempt-handling.md` — Failed-attempt handling — same-seed replacement
- `05-leaderboard-build.md` — Leaderboard build — does it consume only rankable outcomes?
- `06-small-sample-probe.md` — Small-sample probe — fewer than five ranked runs
- `07-strong-claim-check.md` — Strong-claim check — can a small sample be presented as a strong result?
- `08-evidence-and-settlement.md` — Evidence and settlement — observable enforcement

- `findings-and-fixes.md` — severity-ranked current findings, exact symbol-level fixes, and a resolved-items register.

## Top findings

| ID | Severity | One-line |
|---|---|---|
| F1 | High | V10 absent from self-check/collect automated evidence [R] |
| F2 | Medium | `collectSeasonEvidence` unreachable in production [S] |
| F3 | Medium | Harness-failure replacement has no production caller [S] |
| F4 | Low | Audit board shares ranked schema [S] |
| F5 | Low | Library `buildLeaderboard` only annotates small samples [R] |
