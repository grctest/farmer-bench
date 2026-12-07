# Stage 3 - Second opinion

`resolveSecondOpinion` reconciles two replies from persisted state rather than taking the caller's preferred answer.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | `manage_consultation action=resolve_second_opinion` exists (`consultation.ts:277-302`), but the schema has no second-reply id |
| Reachable | **Fail (two-reply path)** | Handler calls `resolveSecondOpinion(state, id, clock, seed)` with no `secondId` (`consultation.ts:279-284`) |
| Executed | Partial | Single-source branch runs: `extension_bulletin` accuracy/bias + seeded draw (`consultation.ts:1070-1092`) |
| Effective | Partial | `cleared` gates `applyNutritionistAdvice` (`consultation.ts:813-826`), so one paid reply can be cleared |
| Caller cannot choose answer | Pass | No suggestion/confidence arg is accepted; all derived from persisted replies or the published source |
| Observable | Pass | `secondOpinion` returned by status (`consultation.ts:235`) |

## Trace

- Tool/schema: `manage_consultation` action=resolve_second_opinion; args `id`/`requestId` only.
- Handler: `consultation.ts:277-302`.
- Engine: [[src/farmbench/engine/consultation.ts#resolveSecondOpinion]] - the `secondId` reconciliation branch (`1031-1069`) is only reachable by a direct engine call, not the registry.
- Eligibility guard: agronomist/crop **or** nutritionist/nutrition, unresolved, no existing second opinion (`1019-1028`).
- Persisted state: `ConsultationRecord.secondOpinion`.
- Ledger/NAV: `costCents: 0`.
- Source symbol: [[src/farmbench/engine/consultation.ts#resolveSecondOpinion]]. Evidence class: **source-verified**.

The "two paid replies reconciled" claim is not implemented on the public surface (F111-01).
