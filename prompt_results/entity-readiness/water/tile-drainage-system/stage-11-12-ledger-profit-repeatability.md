# Stages 11-12: ledger/NAV settlement, profit & repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Stage 11 - Ledger, NAV and settlement

| Flow | Symbol | Posting | file:line | Evidence |
|---|---|---|---|---|
| Install | `install_tile` | structures debit / cash credit, acres x 95,000 once | field-work.ts:1435-1447 | source-verified |
| Annual maintenance | `advanceDrainageNight` | day-1 posting of tile+waterway upkeep | automation.ts:332-334 | source-verified |
| Blowout repair | `repair_tile` | structures/cash, 8% of install once | infrastructure.ts:990-1002 | source-verified |
| Night burst of tile | `settleAgronomyCharges`/work order | bound order cost zeroed after direct repair | infrastructure.ts:1026 | source-verified |
| Asset value | `drainageAssessmentCents` (advisory) | reported on field status, no posting | observability.ts:582-584 | source-verified |

Install and repair are integer cents (Math.round), posted once, guarded by cash checks.
A denied install/repair posts nothing. The drainage assessment is explicitly advisory
(`noLedgerPosting: true`, observability.ts:594) - it does not inflate NAV.

## Stage 12 - Profit, invariants and repeatability

Source-derived tile year (not measured):
- Install: -95,000 c/acre one-time.
- Maintenance: -250 c/acre/yr tile, -1,200 c/acre/yr x waterwayFraction.
- Seeded blowout: -8% of install (7,600 c/acre) to repair, plus the yield lost while
  throttled to 15%.
- Recovered: waterlogging relief and faster trafficability reopen.

Invariants: `validateTileSystem` at every state boundary (invariants-extra.ts:1919);
`assertFieldDrainage` guards each helper. Guard paths fail safely (no tile -> 0 drainage,
no gain; frozen -> no reopen). Grid state (`tileCondition`, `tileBlowout`,
`lastTileInspectionDay`) persists across ticks and the year boundary because it is plain
field state. A second season continues the decayed grid.

The economic verdict is **not established**: the yield recovered is a runtime quantity
and no 365-day run was performed. Technical support is **supported**.

## Stage verdicts
- Stage 11: fully functional.
- Stage 12: technical supported; economics not established.
