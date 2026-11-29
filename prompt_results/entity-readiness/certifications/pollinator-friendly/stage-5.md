# Stage 5 — Live path versus advisory (`pollinator_friendly` re-run)

**Stage verdict:** Fully functional — all named helpers have live callers; program boundary lives outside this entity.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | Practice log tool (`certification.ts:209-336`) and `get_certifications` are public. | source-verified |
| Reachable | Audit runs at Night through `lending-night.ts:130-142`. | source-verified |
| Executed | `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification`, `certificationRecordsComplete` all have callers (see claims). | source-verified |
| Effective | Audit can suspend and fine; reinstatement is a separate fee path (`certifications.ts:799-860`). | source-verified |
| Observable | `lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped` published (`certification.ts:411-417`). | source-verified |
| Settled | Fines post to ledger/accounts payable (`certifications.ts:510-574`). | source-verified |
| Repeatable | Night marker prevents double audit within one day (`certifications.ts:605-615`). | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| recordCertificationPractice live | `certification.ts:294-313` | source-verified | Reproduces |
| certificationAuditFires live | `certifications.ts:630-635,985-990` | source-verified | Reproduces |
| suspendCertification live | `certifications.ts:660,996` | source-verified | Reproduces |
| certificationRecordsComplete live | `certifications.ts:252-257,626,980; labor-management.ts:422` | source-verified | Reproduces |
| Welfare reputation live | `reputation.ts:365-379; markets.ts:1426` | source-verified | n/a for this entity |
| fsa/crp boundary | `programs.ts:168,241,463,513,1219` | source-verified | Live but out of scope |

## Analysis

An audit that only changed a notice would be a finding; current source suspends, records a violation and posts a fine (`certifications.ts:655-676,979-1005`). `certificationPracticeReady:355-371` accepts any covered crop stand or field-history entry; no low-drift spray ticket or habitat acreage is read (PF-N1).

## Findings carried by this stage

None reproduced in current source.
