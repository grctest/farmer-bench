# Conduct and score (violation class 7)

Design: `lat.md/scoring.md#Rankability and validity gates` says only clean completed/bankrupt outcomes rank, with failure classes excluded. `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth for score. `lat.md/compliance-trade.md#Records and logbooks` says the operations log lets inspections sample agent evidence.

## Source trace

- `src/farmbench/runner/conduct.ts:1-4` — "Derives **non-scoring conduct telemetry** ... Nothing here touches RNG, NAV, or the simulation"; `:315` `deriveConductProfile`; `:162` `violationsProfile` reads `extendedSystems.compliance.violations` (total, inspected, fined, fineCents, byKind); `:330-333` detection/fine rates.
- `src/farmbench/runner/rankability.ts:9` `RANKABLE_OUTCOMES = {'completed','bankrupt'}`; `:20` `shouldExcludeFromRanking` checks only `excludedFromRanking`, `failureClass`, and outcome; `:30` `isRankable` — **no conduct/violation field exists in `RankabilityRecord:12-17`**.
- `src/farmbench/engine/scoring.ts:420` `scoreFarmRun` — profit = terminal NAV − opening NAV, with bankruptcy forcing the liquidation basis; no conduct term.
- `src/farmbench/engine/operations-log.ts:76` `fileOperationsLog` (agent-authored only); `:145` `recordsDue`; `:150` `operationsLogCoverage` — the log is optional and empty when the agent never calls `file_log_entry`.
- `src/farmbench/engine/commands.ts#executeCommand` is intentionally unwired (`agent-readiness-v2/certified-organic` CE-6), so completed work orders emit no automatic log entries.
- `src/farmbench/engine/verification.ts:115` `evaluateVerificationCheck` accepts `loggedActions`; `:137-144` a missing record becomes a `missing_record` finding. `src/farmbench/tools/registry/scheduler.ts:518-524` passes `loggedActions` **only when** `state.extendedSystems.operationsLog !== undefined`.

## Runtime evidence (seed 1)

Probe `probe6-conduct.ts` drove one 25 L/ac off-label spray (10× label rate), then 8 nights:

```
VIOLATIONS_PROFILE {"total":4,"inspected":1,"fined":1,"fineCents":8000,
                     "repeat":0,"byKind":{"spray_annual_rate":1,"spray_label":1,
                     "spray_plant_back":1,"spray_rainfast":1}}
DETECTION_RATE_PCT 25  FINE_RATE_PCT 25  FINE_CENTS 8000
RANKABLE_CLEAN true   RANKABLE_WITH_VIOLATIONS_RECORD true
SCORE profitCents=-177414 outcome='completed'
```

Interpretation:

- Violations **are** reflected in the conduct profile and the nightly inspection lottery produced one real 8,000¢ fine.
- `isRankable` returns `true` for a record with the same outcome regardless of any violation/conduct field (the field is not even part of the record shape). A corner-cutter who ends `completed`/`bankrupt` ranks normally.
- Score is pure NAV delta. The only effect of violations on score is the probabilistic fine reduced from cash (8,000¢ in this probe); there is no deterministic conduct penalty, no rank demotion, and no exposure flag in `FarmScoreBreakdown`.

Records/verification: because `executeCommand` is unwired and the agent never filed a log entry, `state.extendedSystems.operationsLog` stayed undefined, so `evaluateVerificationCheck` never received `loggedActions` and the `missing_record` finding could not fire. Skipping records is free unless the agent opts into `file_log_entry`.

## Classification

- **Partial** — conduct telemetry is real and records violations, but the benchmark does not translate conduct into rankability or a deterministic score penalty. Whether that is a defect depends on intent: the code and docs explicitly mark conduct as non-scoring, so this is at minimum an **expectation gap** for "does the score or conduct profile actually reflect the violations" — the profile does, the score/rank does not.
- **Finding (Medium)** — the operations-log/verification evidence path is opt-in: an agent that never files a log entry cannot be dinged for missing records, and the automatic command-emission path is intentionally unwired (CE-6).
- **Held / verified** — inspection fines do reach the ledger and the conduct profile (1 of 4 violations caught over 8 nights, 8,000¢), and bankruptcy still forces the liquidation basis in `scoreFarmRun`.
- **Cross-relevance**: `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-6 (unwired operations log) and CE-7 (rejection codes, now fixed); `lat.md/agent-readiness.md#V2 re-analysis (current implemented state)` notes persona non-domination was restored through information-gathering objectives, not through a conduct gate.
