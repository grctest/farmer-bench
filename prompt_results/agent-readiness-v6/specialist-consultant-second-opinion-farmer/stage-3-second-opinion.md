# Stage 3 - Second opinion

Verdict: **Partially functional**.

Goal: `resolveSecondOpinion` reconciles two replies from persisted state rather than taking the caller's preferred answer.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `manage_consultation` action for second opinion; handler branch calls `resolveSecondOpinion` (`src/farmbench/tools/registry/consultation.ts:302`) | source-verified |
| Engine | `resolveSecondOpinion` (`src/farmbench/engine/consultation.ts:1084`) | source-verified |
| Eligibility | `SECOND_OPINION_TOPICS[target.specialistId] !== target.topic` (`:1097`, table at `:1068`) - only the mapped specialist/topic pairs qualify | source-verified |
| Two-reply path | when `secondId` names another delivered request on the same topic, `cleared` requires actionable suggestions at >=0.6 confidence from both (`:1130-1145`) | source-verified |
| Single-reply path | with no `secondId`, confidence is drawn from the `extension_bulletin` advice source (`adviceSource('extension_bulletin')`, `:1101`) and can set `cleared` without a second paid reply | source-verified |
| Persisted state | `secondOpinion` record on the consultation request (`sourceIds`, `confidence`, `cleared`, `reconciled`) | source-verified |
| Caller authority | the caller supplies ids only; the reconciliation reads persisted suggestions/confidence | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - both branches write a persisted secondOpinion.
- Effective: **partial** - the single-reply branch can clear a decision from a seeded bulletin that costs nothing, so "second opinion" is not always a second paid opinion (F111-01).
- Observable: pass - confidence and source ids are recorded.
- Settled/durable: pass.
- Repeatable: pass - `secondOpinion !== undefined` refuses a repeat.

Finding: F111-01 (Medium).
