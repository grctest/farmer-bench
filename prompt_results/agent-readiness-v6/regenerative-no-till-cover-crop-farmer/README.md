# Regenerative no-till / cover-crop farmer — audit index (source-only)

- Prompt: `prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md`
- Audit method: manual source trace only (`read`/`glob`/`grep`, `lat locate` attempted). No bash, no tests/lint/typecheck/`lat check`, no scripts, no live provider, **runtime not re-probed**.
- Planned run identity recorded for every matrix: **seed 1 (planned, not executed) · single-ruleset baseline (no `--ruleset` flag; README.md) · default opening farm state as exposed by `get_field_status` (not executed) · 365-day horizon (day 365 → next `yearIndex`)**.
- Evidence labels: **source-verified** = read in current source this audit; **committed-artifact** = dated committed file (e.g. `docs/reference/tools/*.json`, README/CHANGELOG prose); **historical** = prior finding ID in the prompt's closing notes, re-verified against current source before any status claim.

## Verdict

**Partially functional** (source-only; runtime success is **not** claimed).

- **Technical support: Partially functional.** The narrow loop traces end-to-end through live callers: `set_tillage_system` persists `field.tillageSystem` and booking refuses `till` on no-till (`createOperationWorkOrder`); `plant_field`/`plant_intercrop`/`apply_soil_amendment` mutate persisted field seams; scheduler completion (`runScheduler` → `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion`) and the agronomy Night tick consume amendment uptake/water, intercrop competition and rotation factors; cover termination banks N through `applyNutrients`; harvest grades flow from cumulative quality and `sell_spot` settles through the engine quote. No Critical (core-loop-blocking / money-minting) defect was source-proven. Material defects remain: a no-till policy can be switched onto a field with a pending `till` order and then trip the Night invariant (F22-02, High); whole-field cover + companion termination can double-bank N/residue (F22-03); intercrop biomass/N is instant and biomass-independent (F22-04); plan variance miscounts (F22-01 residual).
- **Economic viability: Not established.** No fixed-seed persona run was executed (per constraints), so persona profitability is **Not verifiable** from this audit. Source prices are provisional (`estimate`/`low` provenance in catalog rows): cover seed 1,900–4,600 ¢/ac, amendments 1,500–9,800 ¢/ac, fixed profile N credits 20–70 kg/ha. The README's published scripted-driver losses on seeds 1–3 are committed-artifact evidence for a *different* (generic crop/layer) driver and do not prove or refute this persona.

## Stage documents

| # | Stage | Document | Gate verdict (source) |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Pass (with friction) |
| 2 | Policy and plan | [02-policy-and-plan.md](02-policy-and-plan.md) | Partial — plan surface defects F22-01/F22-06 |
| 3 | Inputs and planting | [03-inputs-and-planting.md](03-inputs-and-planting.md) | Partial — instant intercrop biomass F22-04 |
| 4 | Tending | [04-tending.md](04-tending.md) | Pass (amendment status misleading, F22-05) |
| 5 | Termination | [05-termination.md](05-termination.md) | Partial — double-credit path F22-03 |
| 6 | Harvest and sale | [06-harvest-and-sale.md](06-harvest-and-sale.md) | Pass |
| 7 | Profit and repeatability | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Partial / economics not established |

Supporting documents: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Prior-lead status (historical → re-verified)

- Prompt closing note "Still open (Medium): F22-01 — `cropPlanLedgerVariance` matches postings by memo substring" — **partially resolved in current source**: `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` now filters by structured `postingFieldId(posting)`, not memo text. The residual defect is coverage, not matching: almost no cost postings carry a structured `fieldId`, and realized lot value is summed across all fields. Tracked as F22-01 (Medium, residual) in this audit.
- Prompt closing note "Resolved since audit: none" is a historical claim from the prompt file, not adopted here; each trace below was re-derived from current source.
