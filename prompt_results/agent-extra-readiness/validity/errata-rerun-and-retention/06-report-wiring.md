# Stage 6 — Report wiring

Verdict: broken for all three policies. Evidence: source-verified.

`season/reports.ts` imports only `runner/rankability.ts#isRankable`, `runner/results.ts`, `validity/evidence.ts#collectArchiveEvidence`, `validity/exploits.ts` and season orchestration (`:1-26`). `#buildSeasonLeaderboard:109-130` filters on `isRankable` and throws when nothing is rankable; `#buildSeasonReport:133-208` builds costs, failures, NAV audits and `NO_ACTION_POLICY`; `#writeSeasonReport:292-299` checks `assertPublicArtifactDisclosesNoSeed` then writes atomically.

None of `detectAdapterDrift`, `requiresRerunForRuleChange` or `assertReplacementOnlyForHarnessError` is consulted, so a stale manifest after a rule change, an unseparated adapter drift, or a bad replacement cannot change the report (E16-F1, E16-F3).
