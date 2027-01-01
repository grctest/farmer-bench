# The grain dry-down and moisture farmer — agentic readiness audit

Source audit for `prompts/scenario-prompts/31-drydown-moisture-farmer.md`, re-derived from the current tree on 2026-12-29. Remediation implemented and verified on 2026-12-31.

## Overall verdict (current, post-remediation)

**Fully functional** — all six open findings (DD-01 through DD-06) are implemented and verified; DD-07 remains resolved and DD-08 remains refuted. The moisture tech tree is wired end to end through the public tool surface (orientation → cut timing → drying → aeration → wet-grain risk → sale → settlement) with corrected drying-fee scaling, bin-gated aeration, phase-consistent equilibrium, crop-aware storage status, honest `forecastMinC` handling, and a single litres-per-point fuel unit.

- **Technical support:** `source-verified` and regression-tested (see [findings-and-fixes.md](findings-and-fixes.md) "Implementation status"). No open defect remains in this report's scope.
- **Economic result:** **not re-probed.** No fixed-seed 365-day dispatcher run was executed, so no profitability claim is made for this persona.
- The `2026-12-29` audit tables below are preserved as a **pre-remediation snapshot** (they show the then-current "Partially functional" statuses).

## Current finding index

| ID | Severity | Summary | Current status |
|---|---|---|---|
| DD-01 | High | On-farm dryer fee ignores moisture points | Implemented and verified |
| DD-02 | Medium | `aerate` can dry a lot that is not in any bin | Implemented and verified |
| DD-03 | Medium | `get_storage_status` equilibrium uses daily-mean air | Implemented and verified |
| DD-04 | Low | `grainStorageRiskReadout.status` hard-codes 15% | Implemented and verified |
| DD-05 | Low | `harvest_field` advertises `forecastMinC` but ignores it | Implemented and verified |
| DD-06 | Low | Dryer fuel "litres" vs calibrated "gallons" unit drift | Implemented and verified |
| DD-07 | Resolved | `resolveAerationHumidity` has a production caller | Re-verified resolved |
| DD-08 | Refuted | `targetMoisturePct`/`availableHours` schema claim | Re-verified refuted |

## Pre-remediation audit snapshot (2026-12-29)

The material below is the original pre-remediation audit record, preserved for evidence.

### Pre-remediation overall verdict

**Partially functional** — the moisture tech tree is wired end to end through the public tool surface (orientation → cut timing → drying → aeration → wet-grain risk → sale → settlement), but three live defects weaken the persona's core economic edge and two readouts are internally inconsistent.

- **Technical support:** `source-verified` sizeable loop. Every stage is exposed, reachable, executed by a real handler, persisted and observed. Defects found: 1 High, 2 Medium, 3 Low (see [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic result:** **not re-probed.** No fixed-seed 365-day dispatcher run was executed (runtime probes were optional and not authorised). Source-derived arithmetic shows the recorded rules under-charge on-farm drying by a factor equal to the moisture points removed, which distorts the very margin this persona is built around. No profitability claim is made for this persona.

## Evidence basis

Every artifact in this report uses the same evidence basis:

- Evidence classes used: `source-verified` only. No `runtime-probed` claims; no `committed-artifact` or `historical` claim is used as current status.
- `seed`: **not run** (no runtime probe). Where a seed would be needed, the scripted analogues are `scenario-farm-year` / `scenario-crops-only`; the default opening is `buildStartingState`.
- `rulesetId`: `realism_v1` (`src/farmbench/engine/run-config.ts`).
- Opening scenario: default `buildStartingState` (`src/farmbench/engine/scenario.ts`); the closest scripted opening is `crops-only-year` (`src/farmbench/runner/scenario-library.ts`).
- Horizon: 365 days (four phases per day = 1,460 ticks).
- Method: `lat.md` design docs first, then source-first re-derivation. Prior reports were not used to establish status.

## Per-stage verdicts

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fully functional (source-verified) |
| 2. Cut timing | [02-cut-timing.md](02-cut-timing.md) | Partially functional (forecastMinC schema drift) |
| 3. Drying | [03-drying.md](03-drying.md) | Partially functional (High: fee unit) |
| 4. Aeration and equilibrium | [04-aeration-equilibrium.md](04-aeration-equilibrium.md) | Partially functional (Medium: unstored aeration, readout air mismatch) |
| 5. Wet-grain risk | [05-wet-grain-risk.md](05-wet-grain-risk.md) | Fully functional (source-verified; Low status-band drift) |
| 6. Sale | [06-sale.md](06-sale.md) | Fully functional (source-verified) |
| 7. Profit | [07-profit.md](07-profit.md) | Partially functional (economics not re-probed; drying-fee defect) |

## Finding index

| ID | Severity | Summary |
|---|---|---|
| DD-01 | High | On-farm dryer fee ignores moisture points (per-bu-per-point catalog rate applied as per-bu) |
| DD-02 | Medium | `aerate` can dry a lot that is not in any bin |
| DD-03 | Medium | `get_storage_status` equilibrium uses daily-mean air, while aeration uses phase air |
| DD-04 | Low | `grainStorageRiskReadout.status` hard-codes 15% instead of the crop safe ceiling |
| DD-05 | Low | `harvest_field` advertises `forecastMinC`, but the handler ignores it without echoing it |
| DD-06 | Low | Dryer fuel "litres" vs calibrated "gallons" unit drift in the planner/default |
| DD-07 | Resolved | V31-01: `resolveAerationHumidity` now has a production caller (`storageAirForDay`) |
| DD-08 | Refuted | V31-04: `targetMoisturePct` and `availableHours` are in the generated schema and read by the handler |

## Report contents

- [01-orientation.md](01-orientation.md) — pre-harvest field/lot/weather observability
- [02-cut-timing.md](02-cut-timing.md) — harvest scheduling and moisture-coupled settlement
- [03-drying.md](03-drying.md) — `manage_storage` estimate/dry/dry_batch and `store_grain`
- [04-aeration-equilibrium.md](04-aeration-equilibrium.md) — `manage_storage action=aerate`
- [05-wet-grain-risk.md](05-wet-grain-risk.md) — wet clocks, mycotoxin, heating, Night shrink
- [06-sale.md](06-sale.md) — `settle_elevator`, `sell_spot`, `sell_direct` parity
- [07-profit.md](07-profit.md) — 365-day economics and durability
- [findings-and-fixes.md](findings-and-fixes.md) — ranked defects with exact fixes and regression scenarios
- [verification.md](verification.md) — anchor resolution and method

## Scope guardrails

Only farming operations and moisture functionality were audited. Bin capital, elevator choice, contracts, processing, household life and succession were ignored except where a moisture decision directly changes them. No source, test, catalog, config or `lat.md/` file was modified.
