# Agent-readiness audit — The ration-and-FCR farmer

Source-verified audit of FarmBench at `/workspace/farmer-bench`, re-run against the **current** source on 2026-12-18. This folder deliberately overwrites the prior run's results.

## Overall verdict

- **Technical support: Partially functional.** The narrow nutrition loop (orient → design mixes → weather-adjust → deliver → grow → hazards → settle) is wired from `TOOL_REGISTRY` through handlers into the Night tick, ledger and NAV. Most advertised seams have live callers and single-authority gates. One **High** caller-trust defect in the water path and one still-open **Low** feed-hazard data gap prevent a "fully functional" classification.
- **Economic viability: Not verifiable.** Source-only; no fixed-seed 365-day persona run and no dispatcher probe were executed (operator forbade tests; no live model provider; probe not authorized). Committed profitability artifacts are dated evidence, not proof of this persona, and the generic scripted reference is not profitable on seed 1.

## Audit setup recorded before evidence collection

| Item | Value | Evidence class |
|---|---|---|
| Seed | `1` (example fixed seed; **runtime not re-probed**) | stated setup |
| Ruleset id | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig` L233) | source-verified |
| Difficulty / observability | `standard` / `full` defaults (run-config L207, L214-215) | source-verified |
| Livestock detail | `individual` (run-config L128-140, L235) | source-verified |
| Active domains | livestock (opening herd `H-001`, 60 layers), `field_work`, `inputs`, `finance`, `observe`, machinery/water structures | source-verified |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState`; `LIVESTOCK` L223-237 (H-001 layer, 60 head, 0 feed/water reserve); structures include `water_system` L146-153 | source-verified |
| Horizon | 365 days, 4 phases/day (M/A/E/N + reflection), 1,460 ticks | source-verified |
| Runtime probe | **Skipped** — no fixed-seed dispatcher probe, no `bun test`, no live model. All behavior claims are static file/symbol evidence. | stated setup |

## Evidence-class legend

- **source-verified** — derived from reading current source in `src/farmbench/**`.
- **committed-artifact** — dated docs/artifacts (`CHANGELOG.md`, `lat.md/**`, `docs/reference/**`); historical evidence, not proof of current runtime.
- **runtime-probed** — a live dispatcher/test run. **None in this audit.**
- **historical** — prior findings or prose carried forward as leads only.

## Documents in this folder

| File | Contents |
|---|---|
| `stage-01-orientation.md` | `get_herd_status`, `manage_livestock` inspect/reserves/growth_curve, `get_winter_ration` |
| `stage-02-mix-design.md` | `order_input`, `mix_tmr`, `manage_livestock action=feed`, `evaluateRation` → gain |
| `stage-03-weather-adjustment.md` | heat-intake and frozen-water adjustment; water/thaw/repair recovery |
| `stage-04-delivery-discipline.md` | integer-kg debits, share allocation, hunger/thirst, bunk, sorting, switch penalty |
| `stage-05-growth.md` | `growth_curve` vs persisted weight/condition/reserve; `advanceHerdForTick`/`advanceHerdDetail` |
| `stage-06-hazards.md` | mold/minerals/copper, treatment + withdrawal persistence, sale gates |
| `stage-07-profit.md` | feed/loss/treatment/mortality/settlement/NAV across a season and second cycle |
| `findings-and-fixes.md` | ranked findings with exact file/symbol fixes and regression scenarios |
| `verification.md` | gate-by-gate verification ledger, callers of named helpers, what was and was not re-probed |

## Scope guardrails honored

No home-life/succession, breeding programme, grazing rotation, or price-strategy audit. Breeding/health/market mechanics are touched only where a ration decision changes them. No source, test, catalog, config or `lat.md/` file was modified.
