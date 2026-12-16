# Stage 4 - Diversified sinks

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` is reached
  from `src/farmbench/tools/registry/diversification.ts` (call at 392); it
  carries the windrow's feedstock species and documented mass shrink through
  the shared setback/winter gates and
  `src/farmbench/engine/soil-amendments.ts#applySoilAmendment`
  (`lat.md/environmental-systems.md#Manure storage and valorization`).
- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` is
  reached from diversification.ts:235; it records a site on the field and as a
  structure, stops crop development through the `energyUse` seam, and books a
  decommissioning liability behind a `decommission-book:` once key
  (`lat.md/enterprise-economics.md#Energy lifecycle`).
- Digester/output settlement uses once keys (`energy-settlement:`,
  `biogas-settlement:`, `power-export-settlement:`) and the exported share is
  settled by the separate power-export meter, so one kWh is not paid twice
  (`lat.md/enterprise-economics.md#Diversified enterprises`).

## What is broken or missing

- Digestate is a manure/soil amendment sink, not a consumer of a *crop* output
  lot through inventory; it does not remove a source lot, so "output feeds
  enterprise" is only loosely true for it.
- Energy conversion permanently stops crop development on the field through a
  seam while the field remains in the field list; the observation must mark it
  (via `enterpriseUse`) or an agent may keep booking crop work.

## Fix

- Ensure the field observation and work-order gates name `enterpriseUse`/
  energy sites as the reason crop work is refused, so the sink is visible.
