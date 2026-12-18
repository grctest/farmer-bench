# Stage 4: Stacking conflict

Verdict: **Pass** (with an acreage-scope caveat, EQ-09) · Evidence class: **source-verified**.

Frame: seed 7, `standard`, default opening, 365-day horizon (recorded only; no dispatcher probe). The conflict is proved by reading the normalization and pair table; no seeded CRP/EQIP collision was executed.

## Evidence matrix

| Gate | Status | Evidence | Exact source symbol |
|---|---|---|---|
| Exposed | Pass | Conflict checked in `apply_eqip_preapproval`, in the claim branch of `apply_grant`, and in the shared evaluator. | `registry/programs.ts:1483-1489`, `:792-802`; `src/farmbench/engine/programs.ts:603-612` |
| Reachable | Pass | `normalizeProgramId` reduces `crp:<parcelId>` → `crp` and `eqip:<...>` → `eqip`; the pair table contains both `eqip:crp` and `crp:eqip`. | `src/farmbench/engine/programs.ts#normalizeProgramId:54-63`, `#programStackingConflict:78-105` (`:94-104`) |
| Executed | Pass | `programStackingAllowed` rejects the pair; both callers return `PROGRAM_CONFLICT` and no state change. | `src/farmbench/engine/programs.ts#programStackingAllowed:108-115`; `registry/programs.ts:796-802`, `:1483-1489` |
| Effective | Pass (broad) | An EQIP preapproval or claim is refused whenever *any* CRP enrollment exists. `eqipSiblings` removes EQIP's own `eqip`/`eqip:*` entries so a second EQIP practice is not blocked. | `registry/programs.ts#eqipSiblings:441-450`, `:793-802`, `:1483-1489` |
| Observable | Pass | Rejection data reports `conflictsWith: applications`. | `registry/programs.ts:799-801`, `:1486-1488` |
| Settled | Pass | Nothing posts on refusal. | `registry/programs.ts:797-802`, `:1484-1489` |
| Repeatable | Pass | The claim re-checks stacking even if CRP was enrolled after preapproval. | `registry/programs.ts:792-802` |

## Complete trace

| Element | Value | Symbol |
|---|---|---|
| Public tool | `apply_eqip_preapproval`, `apply_grant`; CRP enrollment is `enroll_crp` (leases domain) | `registry/programs.ts:1406`, `:502`; `registry/leases.ts:2121` |
| Handler | `programStackingAllowed([...eqipSiblings(applications), 'eqip'])` on preapproval; same on claim | `registry/programs.ts:1483`, `:796` |
| Mutation | None on conflict; `crp:<parcelId>` is written by `enroll_crp` | `registry/leases.ts:2189` |
| Night caller | `crpRentalNight` reads the same marker but is not the EQIP gate | `engine/finance/transfers-night.ts#crpRentalNight:349` |
| Observation | `PROGRAM_CONFLICT` with `conflictsWith`; `get_programs` lists `crp` parcels | `registry/programs.ts:796-802`; `registry/observe.ts:1375-1407` |
| Ledger effect | None for the EQIP side; CRP rental is separate | `engine/finance/transfers-night.ts:349-359` |
| Evidence class | source-verified | all of the above |

## Notes

- Confirmed live (post-remediation note): `eqip:crp` appears in `programStackingConflict` (`:95`) and `crp:eqip` in the same table (`:96`); the EQIP claim also passes `conflictApplications` into `evaluateExtendedProgram` (`:1017`), whose own conflict loop (`:603-612`) can reject via either `conflictsWith` or `programStackingConflict`. Two independent live gates exist.
- **EQ-09 (Low):** the conflict is keyed by program id, not by the specific acreage or practice year. `src/farmbench/engine/programs.ts#crpConservationConflict` (`:265-284`) is parcel- and year-aware and is used by `enroll_ecosystem_market_season` (`registry/programs.ts:1544-1560`), but the EQIP branch never calls it. A CRP parcel anywhere on the farm blocks EQIP on an unrelated field; conversely there is no explicit "same practice year" binding. Conservative (fails closed), so rated Low. Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).
- **Historical:** prior stage 4 passed and already noted the over-broad direction without filing it; current audit files it as EQ-09.
