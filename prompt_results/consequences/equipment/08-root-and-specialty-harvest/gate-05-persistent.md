# Gate 5 - Persistent

Wear, repair debt, lot grade/contamination, holding clocks, cooler/failure state
and demand standing survive documented boundaries.

## Persistence evidence (source-verified)

- **Machine wear/repair debt:** persisted on the machine record (`condition`,
  `engineHours`, `lastServiceEngineHours`, `readyTick`, `partsStatus`,
  `workshopJobId`); `repairResumeWorkOrderIds` survives a job so a stale record
  cannot resume orders the new job never paused (`machinery-labor.md`).
- **Lot grade/quality:** `storageQuality` on the inventory lot is rewritten in
  place by `advanceStoredCropQuality`; `transferGrainLot` keeps the record
  across bin moves; zero-quantity lots are dropped.
- **Holding clocks:** `storedYearIndex`/`storedDay` start the day-based clock;
  the root alert uses them across year boundaries via absolute ordinals
  (`rootHoldingWindowStatus`, `crop-quality.ts:382-413`).
- **Frost/demand standing:** `storageLossPct`, `cellarRotPct` and demand
  settlements persist in extended state (`flowerDemand.settlements` keyed
  `${yearIndex}:${cropId}:${day}`).
- **Year boundary:** day 365 rolls the clock; nothing in the storage sweep
  clears `storageLossPct`, clamp condition, cellar rot or machine condition.
  `flowerDemandRolloverSnapshot` snapshots demand at the boundary.
  **source-verified** for the code path; a 730-day runtime check was not
  performed (not re-probed).

## Persistence gap

`clampHoldDays` persists and displays (`observe.ts:449-451`) but is never
consumed, so it records a regime without any persisted consequence (F2).

## Verdict

Persistent for realized quality/wear truth. No silent reset was found in source;
a 730-day replay would be required to prove it at runtime.
