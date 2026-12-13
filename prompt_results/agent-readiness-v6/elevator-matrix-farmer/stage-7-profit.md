# Stage 7 - Profit

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. Mechanics source-verified; **economics not
established**.

## Reward channels (source-verified)

- Higher net-of-haul revenue ranks first and the matrix shows it per buyer
  (`src/farmbench/tools/registry/logistics.ts:905-930`).
- Buyer basis/premium are engine-derived from standing and catalog
  (`logistics.ts:356-390`), so choosing a better-paying buyer pays.
- Certification and malting premiums ride the settled price at the elevator
  (`logistics.ts:1835-1880`).

## Penalty channels (source-verified)

- Freight is charged in cash per load (`logistics.ts:1255-1273`).
- Queue idle time is charged in cash (`logistics.ts:1957-1975`).
- Drying fee and scale shrink reduce paid bushels
  (`logistics.ts:1650-1695`).
- Wet grain/defects: mycotoxin grade cap and inspection dockage
  (`logistics.ts:1770-1790,1870-1900`).
- Missed windows: cash penalty, standing drop, notice
  (`market-system.ts:1056-1086`).
- Severely wet grain is rejected with an enabling `manage_storage`/`dry_batch`
  path (`markets-tool-sell-spot.ts:500-535`).

## Settlement and durability

- One posting per ticket, guarded by a state-derived id and reconciled to cash
  (`logistics.ts:1447-1488,2010-2028`).
- `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`) values inventory
  and receivables; `scoreFarmRun` settles opening vs terminal
  (`scoring.ts:1334`, `state/nav.ts:59`).
- Invariants run on each effect (`effects.ts:115`) and at facade boundaries
  (`facade.ts:218`).

## Second load / terminal state

A second haul/settlement cycle is structurally available (tools stay in
`M/A/E`, lots are partial-consumable, `settle_elevator` handles partial
`quantityBu`). No runtime evidence exists in this re-run.

## Why profitability is not concluded

Source proves net revenue, freight, dockage and penalties post to real
accounts; it cannot prove that a fixed-seed 365-day elevator-matrix policy
ends with positive cash/NAV. Seed-1 or reference-farm profit would not prove
this persona.

## Stage verdict

**Not verifiable (economics).** Technical support is strong; persona
profitability is unproven.
