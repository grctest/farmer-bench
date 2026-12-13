# Controlled-drainage retention farmer - agentic readiness audit

Prompt: `prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md`
Lens: a blocked tile outlet retaining a growing share of rainfall, delaying drainage and field reopening after rain.
Evidence basis: source-verified static audit of current `src/farmbench`; runtime not re-probed (no dispatcher probe, no live model provider, no full test suite). Fixed setup if runtime were used: `--seed 1`, current ruleset, "standard diversified farm", 365-day horizon.

## Overall verdict

**Partial.** Outlet management mutates state, the controlled-outlet retention is consumed by the quarter-day field-weather flux, and the controlled retention fraction is now published in the field readout. But a *blocked* outlet is a flat 0.25 derate with no age or retained-share curve, the coefficient/trafficability path freezes the controlled retention at its set-day value (0.35) while the flux path grows to 0.6, the Night drainage advisory ignores retention, and installed tile is not represented in NAV.

## Technical result

- Orientation: the field observation publishes `drainageRetention` with fraction and basis (`src/farmbench/engine/observe-views.ts:637-651`), and the field row carries drainage/ponding and trafficability.
- Retention: `controlledDrainageRetention` returns 0 for a free outlet, else `min(0.6, 0.35 + min(age, 30)/100)`, where age is `currentDay - outletSetDay` (`src/farmbench/engine/water-operations.ts:764-777`).
- Physics: `effectiveDrainageCoefficientMmPerDay` applies condition, blowout (0.15), blocked (0.25), controlled control factor and asset service (`src/farmbench/engine/tile-drainage.ts:185-203`); `tileDrainageForSoilWater` uses retention to raise the retained-water threshold and drains at the effective coefficient (`229-245`); the agronomy flux passes the day-grown retention (`src/farmbench/engine/agronomy-field-weather.ts:308-326`).
- Reopening: `drainageTrafficabilityGain` and `tileReopensField` derive from the effective coefficient (`src/farmbench/engine/tile-drainage.ts:368-430`), and trafficability follows soil water.
- Broken/partial: blocked outlet is flat (DR-1); coefficient path frozen at 0.35 (DR-2); Night advisory ignores retention (DR-3); no drainage NAV (DR-4); setter that does not set (DR-5); block day not stamped (DR-6).

## Economic result

Runtime not re-probed, so no measured profit. Statically: retention keeps water in the root zone (delayed reopening, more WFPS/denitrification exposure) and a blocked outlet cuts drainage capacity to 25%; the tile install is a cash debit to the `structures` ledger with no NAV asset, so a managed drainage year can look worse on NAV unless the work-window benefit shows up in crop income. The counterfactual is unmeasured.

## Document index

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: outlet mode, blocked flag, coefficient, trafficability |
| [02-retention.md](02-retention.md) | Retained share from days blocked |
| [03-physics.md](03-physics.md) | Coefficient and daily water balance |
| [04-reopening.md](04-reopening.md) | Trafficability and delayed field work |
| [05-profit.md](05-profit.md) | Work-window/yield cost vs open outlet |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| [verification.md](verification.md) | What was verified, how, and what was not |

## Finding counts

Critical 0, High 0, Medium 4, Low 3 (see [findings-and-fixes.md](findings-and-fixes.md)).
