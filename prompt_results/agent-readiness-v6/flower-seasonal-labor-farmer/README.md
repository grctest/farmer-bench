# Audit — flower seasonal-labor farmer (prompt 98)

Overall verdict: **Partially functional**
Technical support: **Partially functional** — generic hiring/ramp/fatigue/payroll/PPE loops are live and a flower cut labour charge exists (SL-04), but a hired, skilled, rested cutter does not change flower cut quality, speed, or realised cost the way the persona requires (SL-07/SL-08), and no crew-linked florist delivery commitment exists (SL-09).
Economic viability: **Not established** — no runtime probe; source arithmetic shows double-charging seams (custom crew + cut labour, SL-10) and a per-acre value haircut independent of crew size (SL-12). Generic reference profitability proves nothing for this persona.

| Field | Value |
|---|---|
| Seed recorded | `1` (prompt example; **not run**) |
| Ruleset | single mode (`realism_v1` baseline) |
| Opening scenario | canonical opening farm (`createRun`/`buildStartingState`) |
| Horizon | 365 days |
| Evidence class | **source-verified** (+ **historical** prompt notes); runtime **not re-probed** |

Resolved-since-audit items re-verified (not re-reported as open): SL-04 cut labour posting exists (`applyFlowerHarvestCompletion` → `postFlowerCutLabour` wage-payable path, cash fallback at the published acre rate — note the divisor is `bookedHoursFactor`, not `workerSkillFactor` as the prompt note states); SL-06 `flower_cull` channel exists (`catalog/data/markets/markets.json:118-132`); AUD-02 flower heat branch exists (`crop-zones.ts:1490-1492`); AUD-03 `buyerStandingBlock` before pricing (`markets.ts:159-162`).

## Files

- `stage-1-orientation.md` … `stage-8-profit-repeatability.md`
- `findings-and-fixes.md` — SL-07…SL-14 with exact fixes and proposed +/- regressions
- `verification.md`

## Top findings

1. **SL-08 High** — `flower_cutter` specialty is never required for an actual flower harvest (orders are `harvest` → `machine_operator`).
2. **SL-07 High** — skill/performance/fatigue never reach flower cut settlement (`workerSkillFactor` bypassed by the flower early return).
3. **SL-10 High** — custom-crew gate is booking-time-only (bypassable at activation) and double-charges the same labour the completion posting charges again; hired cutters don't satisfy it.
