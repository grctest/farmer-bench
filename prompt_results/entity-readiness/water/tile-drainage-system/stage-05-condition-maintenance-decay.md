# Stage 5: Condition, maintenance and decay

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Mechanic | Behaviour | file:line | Evidence |
|---|---|---|---|
| Annual decay | `decayTileCondition`: -0.015/year, floor 0.35 | `src/farmbench/engine/tile-drainage.ts:602-616` | source-verified |
| Decay caller | Night on crop-year day 1 (`years: clock.day === 1 ? 1 : 0`) | `src/farmbench/engine/automation.ts:320-343`, `:308` | source-verified |
| Tile maintenance | `tileAnnualMaintenanceCents` = acres x 250 c | `tile-drainage.ts:661-666` | source-verified |
| Waterway maintenance | `waterwayAnnualMaintenanceCents` = acres x waterway fraction x 1,200 c | `tile-drainage.ts:668-673` | source-verified |
| Maintenance posting | annual total debited `utilities` / credited `cash` on day 1 with a `DRAINAGE_MAINTENANCE` notice | `automation.ts:345-380` | source-verified |
| Degraded grid drains less | condition multiplies the effective coefficient, which scales drainage, waterlogging relief and trafficability gain | `tile-drainage.ts:185-203`, `:293-331`, `:368-385` | source-verified |
| Inspection stamp | `lastTileInspectionDay`/`lastTileInspectionYear` written by tile-repair completion | `src/farmbench/engine/crop-interventions.ts:205-217` | source-verified |

Findings:
- **TD-03 (Low):** the inspection stamps have a writer but no reader anywhere
  in `src/` (grep), and no inspection action exists - only a repair writes
  them. Either expose an inspection read or drop the fields.
- **TD-04 (Low):** the annual charge posts without a cash check or
  `postUncoveredObligation` path (`automation.ts:345-370`), so a cash-poor farm
  is silently pushed negative (or into overdraft distress) by a maintenance
  bill it was never given a choice to pay.

Stage verdict: **fully functional** with TD-03/TD-04.
