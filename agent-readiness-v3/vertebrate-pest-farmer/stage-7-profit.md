# Stage 7 — Profit (does exclusion pay over a 365-day year?)

## Intended behavior

Prompt section 3.7 asks whether a fixed-seed 365-day year rewards timely exclusion and punishes unprotected fields, or whether wildlife is cosmetic. Design chain: `lat.md/precision-agronomy#Vertebrate pests` (seeded pressure, controls feeding quality) → `lat.md/crops#Yield and harvest` (quality factors into biological yield, graded at harvest) → `lat.md/finance#Ledger` (control installation is a real cash expense) → `lat.md/scoring#NAV and outcomes`. `lat.md/agent-readiness` records the standing open gap: no profitability floor / fixed-cost-yield calibration.

## What works now

- Every economic link is real and deterministic: `scout_wildlife` charges 2,500 cents and posts a balanced entry; `install_wildlife_control` charges per acre and posts `crop_protection`/`cash` (`src/farmbench/tools/registry/wildlife.ts:68-80`, `src/farmbench/engine/wildlife.ts:367-399`); the audit-traced cash deltas matched the posted amounts exactly on seed 1.
- Damage is not cosmetic in the mechanical sense: `wildlifeFieldFactor` → `fieldPestQuality(..., wildlifeFactor)` → `dailyQuality`/`cumulativeQuality` → `biologicalYieldPerAcre` (`src/farmbench/engine/agronomy.ts:795-824`, `src/farmbench/engine/yield.ts` via `lat.md/crops`). Probe measured a factor of 0.971 after one deer fence (2.9% quality loss) and ~0.9-0.99 across sampled days.
- Pressure draws are isolated on the `wildlife` stream (`src/farmbench/core/rng.ts:72`, `src/farmbench/engine/wildlife.ts:164-181`), so a defended vs undefended comparison is a clean counterfactual with no cross-domain perturbation.
- No dedicated night system is needed; pressure is recomputed from seed+clock each tick, so a season replay is bit-identical.

## What is broken or missing now

- **WF-05 (Medium): no punishment for doing nothing.** A field with no wildlife seam, or scouted but with zero controls, has `wildlifeFieldFactor === 1` (`src/farmbench/engine/wildlife.ts:242,246`). Probe confirmed factor 1 both before scouting and after scouting alone. A strategy that ignores wildlife entirely receives zero wildlife damage, so exclusion cannot be "rewarded" relative to that baseline — only relative to a self-inflicted, partly-mitigated damage state.
- **WF-02 (High): protection decays with no replacement.** Short-lived controls (30-120 days) expire, and the 4-control cap prevents re-installation (`src/farmbench/engine/wildlife.ts:126,351`). A full-season defence cannot be maintained, so late-season pressure peaks (deer peak day 210, crow day 200) arrive with expired repellent/netting and no way to renew them.
- **WF-08 (Info): cost/benefit is not calibrated.** Full four-control coverage on the seed-1 40-acre field costs 436,000 cents ($4,360). Corn yield potential is ~131 bu/ac × 40 ac × 460 cents/bu ≈ $24,000 gross; a 1-3% wildlife factor is roughly $240-$720. Control cost can exceed the damage avoided. This is a product/economic-data decision, the same residual documented in `lat.md/agent-readiness` ("profitability floors and fixed-cost/yield calibration"), not a locally fixable bug.
- **WF-07 (Low): no opportunity advertising.** `get_observation` returns a generic opportunity list (`plant_field`, poultry, processing, herd, ...) with no wildlife entry; the only discovery path is a post-scouting alert (`src/farmbench/engine/wildlife.ts:442-475` via `src/farmbench/engine/observe.ts:913`). An agent that never scouts never learns the domain exists.
- A full 365-day defended-vs-undefended NAV comparison was not run: the brief asks probes to stay short, and the generic "every reference seed loses money" gap means terminal score cannot isolate wildlife. The mechanistic and short-horizon evidence above is sufficient to localize the defects.

## Exact fixes

1. **WF-05:** apply an unprotected baseline damage from fresh observations even with zero controls, and let each control reduce only its target species, so a defended field strictly beats an undefended one (see [stage-5-efficacy.md](stage-5-efficacy.md)).
2. **WF-02:** prune/replace expired controls so late-season peaks can be met (see [stage-4-installation.md](stage-4-installation.md)).
3. **WF-07:** add a `wildlife` opportunity in `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` with `tool: 'scout_wildlife'`, gated on a planted field with no wildlife seam; keep the existing four-item slice rotation constraint in mind.
4. **WF-08:** add a reference-year counterfactual test asserting that a matched-control defended field has higher terminal NAV than an otherwise identical undefended field at seed 1; tune `WILDLIFE_PROFILES.damagePerAnimalDay`, seasonal bands or `WILDLIFE_CONTROLS.costCentsPerAcre` until the margin is robust. Leave absolute profitability calibration to the external-data decision recorded in `lat.md/agent-readiness`.
