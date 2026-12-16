# Gate 5 - Persistent

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Surviving state**: pond condition/resale, `installedYearIndex`, `stockedYearIndex`,
  `growthDays`, residue, water stamps, mortality disposal debt, lot grade.
- **Carrier**: `FishPondState` on `extendedSystems.aquaculture`; structures; inventory lots.
- **Year boundary**: no clearing path at day 365; `pondActionInSeason` explicitly allows a
  carry-over pond stocked in an earlier year to finish grow-out before the new season start, while
  a fresh cycle outside the window is refused.
- **Observation/recovery**: reads and paid actions share fields.

Result: **PASS**.
