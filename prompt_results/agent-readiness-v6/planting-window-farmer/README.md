# Planting-window (calendar-timing) farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were written 2026-11-27 20:11 and were re-derived by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads; every claimed gap below was re-opened in current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` (default) · opening scenario: default/base opening state (not probed) · horizon 365 days (1460 ticks). Evidence classes: **source-verified**, **committed-artifact**; **historical** for prior text. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. GDD/soil-temperature/frost/final-planting curves, phenology, damage persistence, work-order execution and insurance settlement have live production callers. Residual gaps: a caller-supplied `finalPlantingOverride` still restores coverage after the deadline and suppresses the past-final warning (V28-01, High); `get_replant_advice` still lets a caller planting day steer the what-if verdict (V28-02, Medium); coverage-tool ownership citations are stale (V28-03, Low).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day timing-season dispatcher probe was run; the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact) and does not prove this persona.

## Scope

Seven stages of prompt 28 §3: orientation, window planning, planting execution, damage/replant, coverage protection, heat at flowering, profit. Fertility, pest control, harvest logistics and marketing are excluded except where a planting date changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Window planning | Partially functional | [stage-2-window-planning.md](stage-2-window-planning.md) |
| 3 | Planting execution | Partially functional | [stage-3-planting-execution.md](stage-3-planting-execution.md) |
| 4 | Damage and replant | Partially functional | [stage-4-damage-replant.md](stage-4-damage-replant.md) |
| 5 | Coverage protection | Partially functional | [stage-5-coverage-protection.md](stage-5-coverage-protection.md) |
| 6 | Heat at flowering | Fully functional by source | [stage-6-heat-flowering.md](stage-6-heat-flowering.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V28-01 (High)** — `finalPlantingOverride` is accepted from caller input (`registry-work-order-planting.ts:988-995`), stored in effectData (`:1068`) and passed to `finalPlantingCoverage`, which returns `covered` unconditionally when override is true (`timing-curves.ts:974`); the `FINAL_PLANTING_VOID_FACTOR` 0.7 penalty is skipped (`crop-completion.ts:768-775`) and the past-final warning is suppressed (`registry-work-order-planting.ts:259-267`).
2. **V28-02 (Medium)** — `get_replant_advice` prefers caller `plantingDay` over `stand.plantingDay` for the trigger verdict (`observability.ts:2469-2483`) and caller-shaped `rainMmLast48h` over `crustRain48hMm` (`:2485-2488`).
3. **V28-03 (Low)** — Coverage tools cited under stale owners: `file_acreage_report` is in `finance.ts:1280` (not `insurance.ts`), `get_insurance_status` in `observe.ts:1134`, `activate_work_order` in `scheduler.ts:335`.

## Now-fixed / re-verified fixed items

- None of the prior V28 findings were resolved in current source. All three were re-opened and remain as stated above (**source-verified**).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
