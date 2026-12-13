# Stage 6 - Observation and alerts

Verdict: **Fully functional** (source-verified; WR-03 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Scouting | Resistance, limit and visible pressure | `resistance`, `resistanceLimit`, `resistanceVisiblePressure` in the scouting result | `src/farmbench/tools/registry/field-work.ts` (980-984) |
| Alerts | Actionable, with enabling tool | `WEED_RESISTANCE_LIMIT` at the gate and `WEED_RESISTANCE_BUILDING` at >= 0.5, both `scout_field` | `src/farmbench/tools/registry/observability.ts` (460-475) |
| Observation | Field alert | Resistance alert at >= 0.5 with persisted basis | `src/farmbench/engine/observe-alerts.ts` (2315-2327) |
| Status | Raw read | `weedRisk.resistance` from `fieldMoaResistance` | `observability.ts` (446-485) |
| Efficacy disclosure | Resistance effect visible | `resistanceVisiblePressure` maps observed pressure through the factor | `field-work.ts` (981-984) |
| Threshold | Gate published | 0.9 hard block; 0.5 building alert | `field-work-resistance.ts` (24); `observability.ts` (470-474) |

## Trace

`scout_field` -> `sprayResistanceDecision` -> `{ resistance, blocked }`; the observation tail repeats the alert with `enablingTool: 'scout_field'`. The agent can see the number, the limit and the pressure loss. The only gap is that the efficacy effect saturates at 0.5 while the block is at 0.9.

## Findings

### WR-03 - Efficacy cap leaves a silent 0.5..0.9 band (Low)

- Severity: Low (hidden threshold / calibration). Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1669-1671); `src/farmbench/tools/registry/field-work-resistance.ts` (24).
- Why: `fieldPestQuality` receives `Math.min(0.5, resistance.resistance)`, so resistance above 0.5 no longer reduces efficacy, yet the spray is still allowed until 0.9 and then blocked outright. The agent sees resistance climbing with no cost, then a hard stop.
- Fix: either document the cap beside the gate or scale the block threshold from the cap (e.g. block where efficacy would fall below a floor), and publish the remaining headroom in scouting.
- Positive regression: at resistance 0.7 the scouting read states "efficacy capped, 0.2 to block".
- Negative regression: at 0 the factor is unchanged and no alert fires.

## Regression scenarios

- Positive: resistance 0.95 -> `RESISTANCE_LIMIT` and the spray is refused.
- Negative: resistance 0.2 -> no alert and normal efficacy.
