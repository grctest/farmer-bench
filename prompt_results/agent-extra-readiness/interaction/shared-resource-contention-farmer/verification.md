# Verification

## What was verified (source-verified)

- Shared pool is per service/week/year and seeded (`contractor-capacity.ts:121-142`).
- `bookContractor` caps available crew-days at the physically free amount so reputation cannot oversubscribe (`contractor-capacity.ts:388-396`).
- `contractorContext` feeds the accumulated drawdown into the live booking path (`hire-contractor.ts:135-144`, `536-547`).
- Forfeiture is a uniform 25% of locked cost with no enterprise input (`coop-system.ts:557-629`, `contractor-capacity.ts:456-476`).
- Cross-year drawdown filter uses `state.clock.yearIndex` (`hire-contractor.ts:115`) while the pool keys on the booking's year (`:543`).

## What was not verified

- No seeded 365-day run executed. Runtime **not re-probed**; no dispatcher probe or model provider was used.
- Magnitude of the cross-year oversubscription in a real season was not measured.

## rg/grep queries used (scoped to src/farmbench and lat.md)

- `contractorContext|bookContractor|contractorPoolCrewDays|cancellationPenaltyCents|CONTRACTOR_CANCELLATION_PCT` in `src/farmbench/**/*.ts`
- `contractor` in `lat.md/machinery-labor.md`
- booking/settlement reads in `src/farmbench/tools/registry/machinery/hire-contractor.ts` and `src/farmbench/engine/coop-system.ts`

## Evidence summary

| ID | Severity | Class | Symbol |
|---|---|---|---|
| SRC-M1 | Medium | source-verified | `hire-contractor.ts:105-132`, `487-490` |
| SRC-L1 | Low | source-verified | `contractor-capacity.ts:102`, `coop-system.ts:558` |
| SRC-L2 | Low | source-verified | `observe-views.ts:3734-3745` |

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime not re-probed.

## Enhancement pass

Re-verified against current source:

- SRC-M1: `bookedCrewDaysForWeek` year filter
  (`hire-contractor.ts:105-132`, `:115`) vs `bookingYearIndex`
  (`:486-490, 536-547`) and the year-keyed pool
  (`contractor-capacity.ts:121-142, 380-391`) - confirmed; fix needs the wider
  `contractorContext` caller sweep (`machinery.ts:470-473`,
  `hire-contractor.ts:146-161, 163-188, 493-510`).
- SRC-L1: `contractor-capacity.ts:102` vs `coop-system.ts:557-558`; forfeiture
  `coop-system.ts:578-635` - confirmed; fix valid.
- SRC-L2: `observe-views.ts:3734-3745` vs `machinery.ts:461-495` - confirmed;
  fix needs a shared helper and a year key.
- New: `hire_contractor` multi-week window checks only `startWeek` in
  `bookContractor` (`hire-contractor.ts:486-547`;
  `contractor-capacity.ts:354-431`) while crew-days are later distributed over
  all weeks (`hire-contractor.ts:121-130`) - NEW-01, Medium.

Could not re-verify: the magnitude of any oversubscription in a real season;
no seeded run or dispatcher probe was executed. Runtime: not re-probed.

Queries used: grep
`contractorContext|bookContractor|contractorPoolCrewDays|cancellationPenaltyCents|CONTRACTOR_CANCELLATION_PCT`
over `src/farmbench/**/*.ts`; reads of `contractor-capacity.ts`,
`machinery/hire-contractor.ts`, `coop-system.ts`, `observe-views.ts`,
`registry/machinery.ts`.

Evidence-class summary: 4 source-verified findings (3 originals + 1 new);
0 committed-artifact, 0 runtime-probed, 0 historical; 0 invalidated,
0 superseded, 0 needs-runtime.
