# Tile drainage system — FarmBench individual-entity audit

Static audit for `prompts/plan-prompt/water-06-tile-drainage-system.md`.
Re-derived from current source on 2026-12-29.

## Overall verdict

**Fully functional — all nine audit findings implemented and verified (2026-01-02).**
Every defect flagged in the 2026-12-29 audit is now fixed in the shared engine
and covered by targeted regression tests
(`tests/unit/entity-readiness/water-tile-drainage-system.test.ts`, 15 tests)
plus the existing drainage suites. No finding is left partially implemented or
blocked. See the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

The original 2026-12-29 audit verdict is preserved below for traceability.

### Original audit verdict (2026-12-29)

**Partially functional** (source-verified; no runtime probe).

- **Technical support**: the core 365-day loop exists and is wired end to end
  (`install_tile` at 95,000 ¢/acre → quarter-day `tileDrainageForSoilWater` →
  `drainedWaterloggingFactor` / `tileReopensField` → Night maintenance and
  condition → seeded storm blowout → `repair_tile` at 8% → NAV via
  `fieldTileValueCents` → phase-boundary invariant), but one High and four
  Medium defects make parts of the advertised capability inert or exploitable.
- **Economic result**: not runtime-probed. Source arithmetic shows the
  95,000 ¢/acre install capitalises into NAV and only pays back through
  waterlogging/trafficability/yield relief; no fixed-seed season was executed,
  so profitability is not established.

## Evidence basis

- Seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`
  (`scripted_farm_year`), horizon 365 days × 4 phases (1,460 ticks) — recorded
  as the reference for any future probe.
- Evidence classes used: **source-verified** for all claims in this pass;
  **runtime-probed**: none; **committed-artifact**: none; **historical**: prior
  audit caveats for traceability only.
- No `bun test`, full check chain or live model provider was run.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-field-state.md](stage-1-identity-and-field-state.md)
- [stage-2-installation-and-validation.md](stage-2-installation-and-validation.md)
- [stage-3-drainage-feasibility.md](stage-3-drainage-feasibility.md)
- [stage-4-waterlogging-trafficability.md](stage-4-waterlogging-trafficability.md)
- [stage-5-condition-maintenance-decay.md](stage-5-condition-maintenance-decay.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-blowout-repair-waterway.md](stage-7-blowout-repair-waterway.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| F-01 | High | In-band tile design is caller-selectable at a fixed 95,000 ¢/acre price |
| F-02 | Medium | Annual condition decay exactly cancelled by day-1 upkeep credit |
| F-03 | Medium | Controlled-outlet retention sign-inverted in `tileDrainageForSoilWater` |
| F-04 | Medium | `lastTileInspectionDay`/`Year` write-only dead state |
| F-05 | Medium | Annual drainage maintenance posts with no cash guard |
| F-06 | Low | `get_drainage_status` blowout probability omits tile age |
| F-07 | Low | Winterisation `dueCount` counts dryland fields |
| F-08 | Low | Second install / unknown field return generic `VALIDATION_ERROR` |
| F-09 | Low | Unreachable `UNKNOWN_ID` branch in `get_drainage_status` |

All nine rows above are now **Implemented and verified** — see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-02).
