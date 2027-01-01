# Stage 3 — Second opinion

**Verdict: Partial — the recovery path is real but exploitable and not fully
wired** (`source-verified`).

`resolve_second_opinion` reconciles persisted paid replies when `secondId` is
supplied, and its specialist gate now covers all six specialists
(`SECOND_OPINION_TOPICS`). However (F111-01 remains open) the no-`secondId`
branch clears a paid conflict hold from a free `extension_bulletin` draw that is
uncapped and re-rollable across days; the `secondId` branch accepts a second
reply from the same conflicted specialist or from a stale previous season; and
the lawyer/union/accountant/vet gates never read `secondOpinion.cleared`.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `manage_consultation action=resolve_second_opinion` accepts `id` and optional `secondId` | `registry/consultation.ts:316-360`; schema `:72-158` | source-verified |
| Exposed | `SECOND_OPINION_TOPICS` now includes vet, agronomist, nutritionist, accountant, lawyer, union_rep | `engine/consultation.ts:1227-1234` | source-verified |
| Reachable | Preconditions: known record, topic matches specialist, reply resolved, not already cleared | `engine/consultation.ts:1250-1264` | source-verified |
| Executed | Two persisted paid replies are reconciled and both ids recorded | `engine/consultation.ts:1266-1301` | source-verified |
| Executed | Single-reply branch derives a confidence from `extension_bulletin` | `engine/consultation.ts:1305-1332` | source-verified |
| Effective | `cleared` is consumed by the crop spray gate | `registry/field-work-resistance.ts:241-260` | source-verified |
| Effective | `cleared` is consumed by `applyNutritionistAdvice` | `engine/consultation.ts:926-938` | source-verified |
| **F111-01 open** | No-`secondId` branch can clear with a free bulletin; no fee, no cap, retry next day re-rolls | `engine/consultation.ts:1305-1332`; `adviceSource('extension_bulletin')` at `info-network.ts:62-71` | source-verified |
| **F111-05** | `secondId` branch checks only matching topic, not a different/non-conflicted specialist or freshness | `engine/consultation.ts:1266-1290` | source-verified |
| **F111-06** | `contractReviewBlock` and `unionRepLabourBlock` do not read `secondOpinion.cleared` | `engine/consultation.ts:1476-1560` | source-verified |
| Observable | `status` publishes `secondOpinion`; `consultationAlerts` publishes its result | `registry/consultation.ts:274`, `engine/consultation.ts:1633-1643` | source-verified |
| Settled/durable | `secondOpinion` persisted on the record; invariant validates `isValidSecondOpinion` | `engine/consultation.ts:260-268`; `invariants-extra.ts:1760-1783, 1868-1870` | source-verified |
| Ledger | Resolution posts no ledger entry and charges no fee | `engine/consultation.ts:1334-1343` (`costCents: 0`) | source-verified |

## Complete trace

- **Public tool / action**: `manage_consultation` with
  `action=resolve_second_opinion`, `id|requestId|consultationId`, optional
  `secondId|secondConsultationId`.
- **Registration / availability**: same entry as stage 1 (`M/A/E`, no predicate).
- **Handler**: `registry/consultation.ts:316-360` calls `resolveSecondOpinion`
  and returns `{id, cleared, confidence, sourceIds, reconciled}`.
- **Engine mutation**: `resolveSecondOpinion` writes `secondOpinion` on the
  target record only.
- **Scheduler / Night caller**: none; resolution is tool-driven.
- **Persisted state / invariants**: `ConsultationRecord.secondOpinion`
  (`sourceId`, `confidence`, `cleared`, `sourceIds?`, `reconciled?`);
  `isValidSecondOpinion` validates shape.
- **Observation / alert**: status per-request `secondOpinion`; `consultationAlerts`
  includes the reconciled source ids/cleared/confidence/reconciled.
- **Ledger / NAV**: no fee, no posting (`costCents: 0`).
- **Exact source symbols**: `resolveSecondOpinion`, `SECOND_OPINION_TOPICS`,
  `consultEnablingTool`, `consultationIsFresh`, `adviceSource`.
- **Evidence class**: source-verified.

## Why the free-clear branch is a live loophole

`adviceSource('extension_bulletin')` has `accuracy: 0.78`, `bias: 0.02`,
`sellsRecommendation: false`. The branch computes:

- `confidence = 0.78 − 0.02 + (draw − 0.5) × 0.1` = `0.76 ± 0.05`
- `clearanceBar = max(0.6, 0.78 − 0.02) = 0.76`
- `cleared = confidence >= clearanceBar` → a 50% chance per call-day, at zero
  cost, with only `cleared === true` blocking a repeat (`:1259-1262`).
- The draw key is `uniform(seed, 'consult.reliability', clock.day, 'second:' + id, 0)`;
  advancing the day changes the draw, so an agent can retry until clearance.

The `secondId` branch also accepts two conflicted agronomist replies as a valid
reconciliation (no `specialistId`/`conflict` check), and it does not require the
second reply to be fresh (`consultationIsFresh` is not applied to `second`).
The design text in `lat.md/scheduler.md#Contractor service contracts` states
"a non-conflicted source resolves the verification hold", which the code does
not enforce.

## Gate consumption map

| Specialist | `secondOpinion.cleared` read by |
|---|---|
| agronomist / crop | `sprayThresholdBlock` (`field-work-resistance.ts:241`) |
| nutritionist / nutrition | `applyNutritionistAdvice` (`consultation.ts:931`) |
| vet, accountant, lawyer, union_rep | **no consumer** |

`consultEnablingTool` still returns
`manage_consultation action=resolve_second_opinion` for every specialist whose
reply suggests `seek_second_opinion` (`consultation.ts:1378-1384`), so the
published recovery hint is a dead end for four of six specialists.


---

**Post-remediation status (2026-12-31): Fully functional.** The open findings recorded above are implemented and verified; see the *Implementation status* section in [findings-and-fixes.md](findings-and-fixes.md) and the re-verification in [verification.md](verification.md).
