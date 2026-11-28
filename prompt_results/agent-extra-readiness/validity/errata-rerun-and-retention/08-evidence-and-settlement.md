# Stage 8 — Evidence and settlement

Verdict: partial. Evidence: source-verified.

Observable artifacts: `release.json` carries `ruleChangeRerun` when a rerun decision was made (`scripts/release.ts:241`); `SeasonReport` carries leaderboards, failure tallies and NAV audits but no policy checks; `validity-gates --collect` carries no drift/retention fields. The inline probes above are module-level observations, not agent-facing tools.

Settlement: `replaceHarnessFailedAttempt` mutates only attempt records (status/replacement links); indemnity and depopulation settlement live in `livestock-reportable.ts`, unrelated to these policies. Drift and rerun helpers are pure — they never mutate state, cash or archives.

An agent therefore cannot observe a specific drift or replacement-policy violation through a blocking publication artifact, even though the underlying arithmetic and rejection codes are correct.
