# Gate 4 - Propagating

Real callers reach the whole herd, other rations/lots, shared milking/crew
capacity, water, processors and liabilities.

## Verified propagation (source-verified)

- **TMR -> herd:** the ration lot's composition, calibration debit and hazard feed
  the herd's intake/health state through the feed action
  (`registry-livestock.ts:720-830`), and the 7-day top-dress alters milk yield
  (`livestock-tick-helpers.ts:527-532`).
- **Parlor -> herd -> milk:** parlor condition reaches per-head output via
  `machineWorkRateFactor` (`livestock-tick-helpers.ts:536-538`); calibration
  overdue raises SCC and cuts components (`registry-livestock.ts:1673,1756-1762`).
- **Tank -> lot -> processor:** tank temperature decides dump share, milk lot
  quality and the outlet block (`milkOutletBlock`, `dairy-operations.ts:911-991`),
  reaching the processor and every alternate outlet through the shared lot gate.
- **Herd -> calves/water:** disease and mastitis spread through herd health,
  water reserves and reproduction; contaminated milk lots stay in inventory until
  sold or dumped.
- **Shared capacity:** a broken parlor/mixer consumes crew/machine slots and
  pauses work.

## Verdict

Propagation is real across all three assets and onward to processor refusal.
