# Stage 4 - Program conflict

Test question: is stacked enrolment rejected as `PROGRAM_CONFLICT` where documented, and does the agent see the permanence obligation before enrolling?

Verdict: **PASS** (with F-27-03 as a Low dead-helper note).

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Pairwise conflict table | `src/farmbench/engine/programs.ts#programStackingConflict` (78-105): identical ids conflict; ARC vs PLC on the same crop conflict; crp conflicts with eqip, arc and plc | source-verified |
| All-pairs check | `#programStackingAllowed` (108-115) | source-verified |
| Approval combines eligibility, funds and no stacking conflict | `#programApproved` (29-35) | source-verified |
| `programApproved` has no caller in `src/farmbench` | `grep programApproved(` returns only the definition | source-verified |
| Live conflict rejection at CRP enrolment | `src/farmbench/tools/registry/leases.ts#enroll_crp` 2198-2216 -> `PROGRAM_CONFLICT` | source-verified |
| Live conflict rejection on extended programs | `programs.ts#evaluateExtendedProgram` 603-612 -> `PROGRAM_CONFLICT` | source-verified |
| CRP blocks ecosystem claims | `programs.ts#crpConservationConflict` (265-284), used at ecosystem enroll (`advanced-systems.ts` 2089-2104), verify (2236-2252), settle (2319-2335) and inside verification (`ecosystem-markets.ts` 694-703) | source-verified |
| Ecosystem stacking conflicts | `ecosystem-markets.ts#ecosystemStackingConflict` (324-335) and `#ecosystemEnrollmentDuplicate` (338-351) | source-verified |
| Permanence terms are on the record at enrolment | `ecosystemEnrollmentRecord` line 225 (`permanenceYears = min(program permanence, contractYears)`), returned by the enroll tool (2182-2189) and priced as pending clawback by `get_ecosystem_markets` (327-330) | source-verified |
| Observation slice shows ecosystem records | `observe-views.ts` 1803-1821: id, programId, status, creditsIssued, enabling tool - no permanence field | source-verified |

## Trace

Stacked enrolment: an agent already holding `crp:P-1` calls `enroll_crp` for another parcel that conflicts? CRP keys are per parcel, so a second CRP parcel does not conflict with the first. It calls `apply_grant {program_id: 'eqip'}` while CRP is active: `evaluateExtendedProgram` sees the active CRP id and rejects `PROGRAM_CONFLICT`. It calls `enroll_crp` while an ARC election is active: `programStackingConflict('arc_plc:ARC:<crop>', 'crp:P-1')` normalises to `arc:crp`, in the conflict set, so `PROGRAM_CONFLICT`.

Ecosystem on CRP: `enroll_ecosystem_market` on a field of a CRP parcel returns `PROGRAM_CONFLICT` with `conflictsWith: crp:<parcel>`; the same guard blocks verify and settle, and the verification path re-checks it.

Permanence visibility: at enrolment the record returned includes `permanenceYears` and `endsYearIndex`; `get_ecosystem_markets` reports `pendingClawbackCents` (zero until verified, then the doubled amount). The general observation slice omits permanence, so the disclosure is in the tool responses rather than the briefing.

## Finding

F-27-03 (Low): `programApproved` is exported and documented but has no live caller; conflict enforcement is implemented at the two tool boundaries instead. This is a documentation/dead-code sync issue, not a bypass. Detail in `findings-and-fixes.md`.
