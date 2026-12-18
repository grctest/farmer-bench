# Audit index — the controlled-drainage-retention farmer

Lens: a blocked tile outlet retains a growing share of rainfall, delaying drainage and field reopening after rain. Audit is **source-verified** against the current `src/` tree and the non-test design docs (`lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/crops.md`, plus the other non-test `lat.md` pages and root `README.md`).

Runtime note: per operator instruction, **no tests were run and no fixed-seed dispatcher probe was re-executed**. Stage 5 conclusions rest on static file/symbol evidence only; no live model provider was invoked.

Verdict: **READY WITH GAPS** — the outlet actions are exposed, reachable and functional, the retention factor *is* consumed by the live field-weather tick, and physics reaches trafficability and work-order gates. The lens-specific gaps are that a *blocked* outlet uses a fixed 0.25 coefficient derate with no "day blocked" tracker, retention is age-only and its growth is frozen in the coefficient path, and there is no paired outlet-management counterfactual to evidence a profit delta.

## Stage documents (section 3 of the prompt)

1. [01-orientation.md](01-orientation.md) — does the field readout expose outlet mode, blocked flag, drainage coefficient and trafficability?
2. [02-retention.md](02-retention.md) — does `controlledDrainageRetention` grow with days blocked and bound the retained share from state?
3. [03-physics.md](03-physics.md) — do the effective coefficient and `tileDrainageForSoilWater` change the daily water balance on the very next tick?
4. [04-reopening.md](04-reopening.md) — does trafficability follow the retained water so field work is genuinely delayed?
5. [05-profit.md](05-profit.md) — static evidence for a work-window and yield cost versus an open outlet (no runtime probe).

## Roll-up

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes, plus the **Resolved since prior audit** subsection.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 3 |
| Total | 6 |

## Top findings

- **F1 [Medium]** A blocked outlet is a literal `0.25` coefficient derate and no `outletBlockedDay` is persisted, so "retention grows with days blocked" is not modelled for the blocked-outlet path (`tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `FieldDrainage`).
- **F2 [Medium]** `controlledDrainageRetention` is age-only (no soil water/weather) and the effective-coefficient path freezes it at age 0 (`tile-drainage.ts#outletControlFactor`).
- **F3 [Medium]** No paired `drainage_retained`/`drainage_free` counterfactual lens, so there is no fixed-seed full-year NAV evidence for the outlet edge (`runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`).
