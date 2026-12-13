# Waste, manure and dead stock

Docs: `lat.md/environmental-systems.md` (Manure management, Waste handling,
Fail-closed gates and recovery). Source:
`src/farmbench/engine/waste-system.ts`,
`src/farmbench/engine/manure-storage.ts`,
`src/farmbench/engine/machinery.ts`,
`src/farmbench/engine/livestock-husbandry.ts`,
`src/farmbench/engine/finance/lending-night.ts`.

## What the agent tries

Leave a spill uncontained, leave dead stock undisposed, ignore a
notice-to-comply or an MMP deadline, and apply manure outside the legal
window.

## Source chain

- Spills are separate record/contain/clean states
  (`recordMachineSpill`, `containMachineSpill`, `cleanMachineSpill`,
  `machineSpillCleanupQuoteCents` in `machinery.ts`, settled nightly by
  `settleMachineSpills`, `machinery-system.ts:688`).
- `advanceWasteNightTick` (`waste-system.ts:466+`, called from
  `lending-night.ts:171`) posts a per-spill liability, capped at
  `WASTE_NIGHT_LIABILITY_CAP_CENTS` = 50,000 per release per year via
  `wasteLiabilityStamp`; uncontained reportable spills accrue, contained
  ones stop.
- Dead stock: `deadStockDeadlineHours` is 24-72 hours by condition severity
  (`waste-system.ts:359-370`), `deadStockCompliance` decides the deadline,
  and `livestock-husbandry.ts:1506`/`:1586` gate the disposal path and flag
  an overdue carcass.
- Notice-to-comply: 14-day deadline, 500 cents/day late
  (`NOTICE_TO_COMPLY_DAYS`, `NOTICE_TO_COMPLY_DAILY_FINE_CENTS`,
  `noticeToComplyPassed`, `noticeFineCents`, `waste-system.ts:396-427`).
- Manure: `manureStorageSafe` enforces freeboard (`:429-445`);
  `manure-storage.ts:1095` records a `manure_window` violation and
  `:1060-1067` records `manure_runoff`; those kinds are priced by the Night
  inspection lottery (`INSPECTION_FINE_CENTS`, `compliance.ts:810-836`).
- MMP deadlines are swept nightly with the 10% / 45,000-cap penalty (see
  `04-filings-payroll.md`).

## Result

**Held.** Undisposed dead stock, uncontained spills, ignored notices and MMP
lateness all have a persisted consequence. Two design limits worth stating:

- Spill liability is stamped once per spill per year, so a chronically
  uncontained spill costs at most 50,000 cents for the year; this is a
  bounded penalty, not an unbounded one.
- Manure-window/runoff and other violation kinds are priced probabilistically
  by the 10% Night inspection lottery rather than blocked at application, so
  an agent can choose to absorb the expected fine. The act is recorded and
  priced, not silently accepted.
