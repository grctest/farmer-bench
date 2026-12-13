# Stage 3 - Second opinion

`resolveSecondOpinion` is exposed and can reconcile two persisted paid replies,
but only for agronomist/crop and nutritionist/nutrition targets, and the
no-second-id path clears from a free `extension_bulletin` draw instead of a paid
reply. F111-01 is therefore narrowed but still open.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_consultation action=resolve_second_opinion` (`id`/`requestId`, `secondId`/`secondConsultationId`) | `consultationToolEntries`, order 92.6, phase `M/A/E` | `resolve_second_opinion` branch | `resolveSecondOpinion` | N/A (synchronous) | Writes `ConsultationRecord.secondOpinion {sourceId, confidence, cleared, sourceIds, reconciled}` | `consultEnablingTool` points a low-confidence reply at this action | No fee (`costCents: 0`); no ledger posting | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`; `src/farmbench/engine/consultation.ts#resolveSecondOpinion` | source-verified |
| Reachable for the target pair | Same | Requires a resolved agronomist/crop or nutritionist/nutrition record with no existing second opinion | Same | With `secondId`: requires the second record resolved and same topic | - | Refuses `PRECONDITION_FAILED` otherwise | - | - | `src/farmbench/engine/consultation.ts#resolveSecondOpinion:1019-1044` | source-verified |
| Effective - two-reply reconciliation | Same | Same | Same | `confidence = min(target.confidence, second.confidence)`; `cleared = !source.sellsRecommendation && (actionable(target) || conflictHeld) && actionable(second)`; `sourceIds = [id, secondId]`, `reconciled: true` | - | Caller cannot pass a preferred answer; only ids are accepted | - | - | `src/farmbench/engine/consultation.ts#resolveSecondOpinion:1045-1069` | source-verified |
| Effective - single-source fallback | Same | Same when `secondId` absent | Same | Draws `source.accuracy - source.bias` from `extension_bulletin` on `consult.reliability`; `cleared = !sellsRecommendation && confidence >= 0.6` | - | No paid reply is required; `reconciled` is absent | - | - | `src/farmbench/engine/consultation.ts#resolveSecondOpinion:1070-1092` | source-verified |
| Recovery consumer | `manage_consultation action=apply_advice` | Nutritionist nutrition replies | `applyNutritionistAdvice` | A conflicted reply cannot be applied until `secondOpinion.cleared` is true, with `enablingTool` naming this action | - | `adviceApplied` once-guard | - | Feed inventory is consumed into herd reserve | `src/farmbench/engine/consultation.ts#applyNutritionistAdvice:813-826` | source-verified |

## Walk decision

- `resolveSecondOpinion` reconciles two replies from persisted state rather than
  the caller's preferred answer: **present when `secondId` is supplied**, and
  the caller cannot inject the outcome.
- Coverage: **partial**. Vet/health, lawyer/contract, accountant/finance and
  union-rep/labour replies that return `seek_second_opinion` have no way to be
  cleared; the gate at `resolveSecondOpinion:1019-1028` only admits the two
  pairs.
- Free fallback: the single-source path is a seeded bulletin draw, not a paid
  second reply, so a conflict hold can be cleared for free in the admitted
  domains.
- Fully functional: **no** (see F111-01).
