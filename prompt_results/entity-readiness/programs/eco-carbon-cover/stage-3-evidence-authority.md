# Stage 3 — Evidence authority

## Scope

`verifyEcosystemCreditsFromState` reads persisted evidence and rejects
hand-built `practiceVerified` or `loggedActions` flags.

## Verdict

**Not functional.** The seam is *designed* correctly — it ignores caller
`practiceVerified`, ignores unbound `loggedActions`, requires corroborated
completed work orders, and rejects foreign fields — but the required
`filedByAgent` flag cannot be set on an auto-logged completed work order, so
every genuine claim is rejected (EC-01). **No verification can succeed through
the public tool surface.**

## Evidence matrix

| Check | Evidence | Anchor | Result |
|---|---|---|---|
| Caller `practiceVerified` cannot be supplied | `source-verified` | `verify_ecosystem_credits` schema has no `practiceVerified`; handler calls `verifyEcosystemCreditsFromState` which hard-codes `practiceVerified: true` internally | Pass (flag is unreachable) |
| Caller `loggedActions` alone is not evidence | `source-verified` | `ecosystemEvidenceValid(evidence, record, state)` → `corroboratedPracticeAction` requires a completed work order in `state.workOrders` | Pass |
| Evidence must target the enrolled field | `source-verified` | `ecosystemEvidenceValid`: `evidence.fieldId !== record.fieldId` → false | Pass |
| Evidence cannot exceed field acreage | `source-verified` | `ecosystemEvidenceValid`: `record.acres > field.acres` → false | Pass |
| Cross-program stacking rejected at verification | `source-verified` | `verifyEcosystemCreditsFromState` → `ecosystemStackingConflict(...)` → `PROGRAM_CONFLICT` | Pass |
| CRP conservation conflict rejected | `source-verified` | `crpConservationConflict` in `verifyEcosystemCreditsFromState` and handler | Pass |
| Required practice actions correct for `cover_crop` | `source-verified` | `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS['cover_crop'] = ['plant']` | Pass |
| Practice eligibility reads the same corroborated work orders | `source-verified` | `ecosystemFieldPracticeEligible` maps `filedByAgent: entry.filedByAgent` into `evaluatePracticeEvidence` | **Fail (EC-01)** — requires `filedByAgent === true` |
| An agent can produce a `filedByAgent:true` bound entry | `source-verified` | `fileOperationsLog` rejects any second entry for the same `workOrderId` with `ALREADY_FILED` | **Fail (EC-01)** |
| Re-verification in the same year does not re-issue | `source-verified` | `verifyEcosystemCreditsForYear`: `lastVerificationYearIndex === yearIndex` returns the record unchanged | Pass |
| Record-status gate rejects inactive records | `source-verified` | `verifyEcosystemCreditsFromState`: `record_not_active` for cancelled/expired/rejected-this-year | Pass |

## Full trace of the blocked path

1. Agent completes a `plant` work order on `F-001` through the scheduler
   (`scheduler/index.ts` calls `recordCompletedWorkOrder`).
2. `recordCompletedWorkOrder` (`operations-log.ts`) appends
   `{ action: 'plant', targetId: 'F-001', workOrderId: 'WO-…',
   filedByAgent: false }`.
3. Agent calls `file_log_entry` with `workOrderId` to add a human-filed record.
   `fileOperationsLog` (`operations-log.ts`) hits
   `if (log.some(existing => existing.workOrderId === workOrderId)) return
   { ok: false, code: 'ALREADY_FILED' }`. Without a `workOrderId` a recordable
   action returns `NO_WORK_EVIDENCE`.
4. `verify_ecosystem_credits` → `verifyEcosystemCreditsFromState`:
   - `ecosystemEvidenceValid(evidence, record, state)` **passes** (it accepts
     the machine-filed corroborated entry);
   - `ecosystemFieldPracticeEligible` builds `corroborated` entries with
     `filedByAgent: entry.filedByAgent` = `false`;
   - `evaluatePracticeEvidence` filters `entry.filedByAgent` and produces
     `['no_filed_practice:cover_crop', 'missing_practice_action:plant']`;
   - the handler writes `status: 'rejected', creditsIssued: 0` and returns
     `REJECTED`.
5. `enroll_ecosystem_market_season` fails earlier at the same seam with
   `FIELD_PRACTICE_INELIGIBLE` (no `no_filed_practice` workaround exists).

The two evidence consumers disagree about the same persisted object:
`corroboratedPracticeAction` (verification) accepts `filedByAgent:false`, while
`evaluatePracticeEvidence` (eligibility) rejects it. That is the root cause of
EC-01.

## Consequence for the loop

No record can reach `status: 'verified'`, so:
- `settle_ecosystem_credits` is unreachable (`NOT_VERIFIED`);
- `ecosystemCreditsNavCents` stays 0;
- the only reachable outcome of an enrollment is the `-14,000 c` registry fee
  on a 40-acre field.

## Next stage

Payment — see [stage-4-payment.md](stage-4-payment.md).
