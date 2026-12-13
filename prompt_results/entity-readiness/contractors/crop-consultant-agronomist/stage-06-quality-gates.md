# Stage 6 - Quality of service and enabling-tool gates

Verdict: **Partially functional** (AGR-03: the conflict hold is narrower than the declared conflict; AGR-05: the hold is clearable for free).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Minimum brief | 12 chars | source-verified: `src/farmbench/engine/consultation.ts:103,351-353` |
| Crop scope | agronomist topic list is `['crop']`; out-of-scope errors | source-verified: `consultation.ts:158-167,324-334` |
| Conflict surfaced before treat | `conflictOfInterest` and `conflictNoted` are on the record and in status | source-verified: `consultation.ts:436-450,639`; `src/farmbench/tools/registry/consultation.ts:220-235` |
| Label/PHI/REI still apply | `spray_field` runs label and legal checks after the consult hold | source-verified: `src/farmbench/tools/registry/field-work.ts:369-420`; `src/farmbench/tools/work-order-label-checks.ts` |
| Conflict-verification spray hold | a fresh agronomist crop consult with conflict and treat/change_plan, or `seek_second_opinion`, or confidence < 0.6, blocks spray unless `secondOpinion.cleared` | source-verified: `src/farmbench/tools/registry/field-work-resistance.ts:221-263` |
| Conflict always forces verification | **no**: the reply converts treat/change_plan to `seek_second_opinion` only when conflicted; `investigate`/`no_action` stay, and the hold only applies to `spray_field` (AGR-03) | source-verified: `consultation.ts:628-633`; `field-work-resistance.ts:221-263` |
| Hold cleared by a real second opinion | `resolveSecondOpinion` reconciles two persisted replies when a second id is supplied | source-verified: `consultation.ts:1029-1070` |
| Hold cleared for free | **yes**: with no second id the legacy `extension_bulletin` source (accuracy 0.78, bias 0.02) draws confidence >= ~0.6 almost surely and clears, at zero cost (AGR-05) | source-verified: `consultation.ts:1029,1072-1090`; `src/farmbench/engine/info-network.ts:65-74` |
| Caller diagnosis cannot bypass | no tool argument sets the consult suggestion/secondOpinion | source-verified: `consultation.ts:1007-1110` |

## Notes

- The hold is the strongest coupling of advice to action in this audit: a conflicted agronomist's treat advice blocks the spray it recommends until verification.
- Its weakness is that the cheapest verification is a free seeded draw, not a second paid specialist.
