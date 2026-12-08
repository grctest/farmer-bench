# Stage 2 - Eligibility

**Verdict: Partially functional.**

`ecosystemPracticeEligible` accepts only the program's exact practice on one of its
eligible crop ids. A nutrient-management or cover-crop label aimed at `eco-biodiversity`
fails because `program.practice === 'habitat_strip'` is required.

Enhancement pass: the crop half of the gate reads the caller's `cropId` and never the
field's crop stand, and the record does not persist a crop id (NEW-01 in
findings-and-fixes.md). Practice equality is enforced; crop eligibility is a caller label,
so the verdict is no longer "Fully functional".

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | enroll tools read `practice`, `cropId`, `acres`, `fieldId` | `advanced-systems.ts:1593-1609`, `programs.ts:1038-1052` | source-verified |
| Executed | exact practice + crop membership check | `src/farmbench/engine/ecosystem-markets.ts:107-118` | source-verified |
| Executed | enrollment throws when ineligible | `src/farmbench/engine/ecosystem-markets.ts:155-159` | source-verified |
| Reachable | field/practice preflight gates the season tool | `programs.ts:1047-1059` | source-verified |
| Reachable | field/practice preflight (non-season) only rejects field errors | `advanced-systems.ts:1604-1619` | source-verified |
| Observable | `FIELD_PRACTICE_INELIGIBLE` returned | `programs.ts:1053-1058`, `advanced-systems.ts:1613-1618` | source-verified |

## Trace

- **Public tool/action and schema**: same two enroll tools as stage 1.
- **Registration/availability**: no prerequisite.
- **Handler**: `ecosystemFieldPracticeEligible(state, {...})` (`ecosystem-markets.ts:242-275`)
  is called before the record is built.
- **Engine mutation**: `ecosystemPracticeEligible` (`:107-118`) is the sole authority;
  `ecosystemEnrollmentRecord` re-checks it (`:155`).
- **Scheduler/Night**: none.
- **Persisted state/invariants**: nothing persists on rejection.
- **Observation**: rejection code with reasons.
- **Ledger/NAV**: no posting on rejection.

## Notes

The season tool rejects any field/practice reason (`programs.ts:1053`). The non-season
tool (`advanced-systems.ts:1610-1613`) only rejects `no_field`/`unknown_field` and lets a
missing operations-log action through with `pendingEvidence` in the response. That is a
deliberate advisory difference, not an eligibility hole: the practice/crop check is
still enforced by `ecosystemEnrollmentRecord`.
