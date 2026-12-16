# Gate 5 - Persistent

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Survives rollover: care ledger records and `day`/`yearIndex` stamps; `HerdState.missedMilkings`; machine `engineHours`/`condition`; paused-order `pausedYearIndex`/`pausedDay` compared through `src/farmbench/core/calendar.ts#absoluteRunDay`; deferred-upkeep `programsState.funds` totals keyed by crop year.
- Snapshot durability: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`.
- **Gap F-02-01 (High, repeat)**: the missed-collection clock is *not* persistent across the year boundary in effect - the record survives, but its reader refuses to age it. A missed pickup in year 0 is never noticed in year 1.
- **Gap F-02-02 (Medium, repeat)**: the annual upkeep cap shrinks with debt points; the cumulative marker persists, so the effect persists for the rest of the year.

No silent healing of care ages or machine hours was found.
