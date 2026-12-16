# Stage 4: Stacking conflict

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Both preapproval and claim run the conflict check | `programs.ts:1480-1486`, `:789-799` |
| Reachable | Active applications are read from persisted state | `programs.ts:444-457` |
| Executed | `programStackingConflict` normalizes `crp:<parcel>` to `crp` and compares `eqip:crp` | `src/farmbench/engine/programs.ts:53-105` |
| Effective | An EQIP claim while any CRP enrollment exists returns `PROGRAM_CONFLICT` | `programs.ts:793-799` |
| Observable | `conflictsWith` lists the applications | same |
| Settled | Nothing posts on refusal | same |
| Repeatable | Check runs again at claim even if CRP was enrolled after preapproval | `programs.ts:789-799` |

## Trace and notes

- Positive: `normalizeProgramId` reduces `crp:<parcelId>` to `crp` and `eqip:<...>` to `eqip`, so the pair table (`programs.ts:94-103`) fires regardless of ids.
- The check is deliberately EQIP-specific: `eqipSiblings` removes EQIP's own prior field/practice entries so a second EQIP practice is not blocked by the first (`programs.ts:444-457`).
- Over-broad in the other direction: any CRP parcel on the farm conflicts with EQIP on any field, not just the same acreage.

Findings: none open.
