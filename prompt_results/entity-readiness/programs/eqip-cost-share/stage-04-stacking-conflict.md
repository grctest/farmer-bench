# Stage 4 - Stacking conflict (`eqip`)

Whether `programStackingConflict` rejects an EQIP claim on acreage already
enrolled in CRP for the same practice year. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Conflict table | `eqip:crp` / `crp:eqip` are explicit conflicts | `programs.ts#programStackingConflict` (`:78-105`) | source-verified |
| CRP key form | `crp:<parcelId>` normalizes to `crp` | `programs.ts:54-63` | source-verified |
| EQIP sibling filtering | EQIP's own entries excluded, CRP retained | `registry/programs.ts#eqipSiblings` (`:444-448`) |
| Claim-time check | `programStackingAllowed([...conflictApplications, 'eqip'])` | `registry/programs.ts:788-798` | source-verified |
| Preapproval-time check | same helper | `registry/programs.ts:1479-1485` | source-verified |
| Evaluator-level check | `conflictsWith: ['crp']` compared against exact active ids | `programs.ts:576-585`; `registry/programs.ts:148` | source-verified |
| Year scoping | conflict is farm-wide and not year-scoped: any `crp:` marker blocks EQIP in every year | `programs.ts:78-105`; `registry/programs.ts:788-798` | source-verified |
| Rejection code | `PROGRAM_CONFLICT` with `conflictsWith` | `registry/programs.ts:795-798` | source-verified |

## Trace

CRP and EQIP conflicts are enforced in both the preapproval and the claim handlers, through the shared stacking table, and the rejection names the conflicting application. Because the CRP marker persists with no term, a parcel enrolled in CRP once blocks EQIP for every later year on the whole farm - the conflict is not scoped to the parcel or the practice year. That over-blocking is the same root cause as the CRP term finding (CRP audit CR-02).

Within the evaluator, `conflictsWith: ['crp']` only matches the exact string `crp`, so it would not catch `crp:<parcelId>`; the handler-level check is what makes it effective.

The "same practice year" expectation is not implemented: the conflict has no year or practice dimension.

## Gate classification

- **Executed: pass** - conflict rejected in both handlers.
- **Effective: partial** - no year or parcel scoping.
- **Observable: pass** - `PROGRAM_CONFLICT` names the conflicting entry.
