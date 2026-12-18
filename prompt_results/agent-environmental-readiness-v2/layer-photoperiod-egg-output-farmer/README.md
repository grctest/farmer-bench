# Layer photoperiod egg output — agent-readiness audit (re-run)

**Lens:** light hours around the 14-hour stimulatory point multiply egg output, with molt suppressing it further. Poultry prompts cover bird lifecycle, not the light-to-lay production curve.

**Persona:** an AI agent playing one fixed-seed 365-day season through the public tool surface, restricted to a layer flock with a controllable light programme. No live model provider was invoked, and no fixed-seed dispatcher probe was run; the operator forbade tests and runtime probing, so **runtime behaviour was not re-probed** — every claim below is derived from current source and committed artifacts.

**Verdict: READY-WITH-GAPS.** The suspected dead/advisory seam is **not** present: `layerLayMultiplier` reaches the nightly egg accrual through `layerProductionFactor`, the light tool persists a bounded 8–18 h value, molt suppresses output, and graded egg lots reach cash and NAV. Remaining gaps: lighting is free, molt *replaces* rather than multiplies the light factor, the `manage_poultry status` multiplier omits the clock/age factor, and there is no paired lighting/molt counterfactual lens.

## Stage documents

| # | Stage | Document | Headline |
|---|------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_observation` exposes light hours, the clocked lay multiplier and molt state; `manage_poultry status` disagrees on the multiplier. |
| 2 | Light programme | [02-light-programme.md](02-light-programme.md) | `manage_poultry action=light` writes a persisted 8–18 h value; cost is zero. |
| 3 | Lay response | [03-lay-response.md](03-lay-response.md) | Light ramp × shell × age drives accrual; molt is a flat 0.15 *replacement*, not a further multiplier. |
| 4 | Night write | [04-night-write.md](04-night-write.md) | The Night programme only advances phases; the lot is booked by a separate collect action, and the multiplier is applied to the accrual. |
| 5 | Profit | [05-profit.md](05-profit.md) | Static economics give a real 14 h-vs-short-day delta; no paired lens or runtime delta is published. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact symbol-level fixes, including the **Resolved since prior audit** subsection.

## Evidence labels

- **source-verified** — read in this checkout (`src/`, `catalog/`, `lat.md/`).
- **committed-artifact** — read from a committed reference file (`docs/reference/`).
- **runtime-probed** — none in this run (explicitly skipped per operator instruction).
- **historical** — the prior report in this folder, treated only as a lead; where it conflicts with current source, current source wins and the conflict is called out under "Resolved since prior audit".

## Design docs read first

Per the prompt, the non-test `lat.md` docs were read before source, with special focus on `lat.md/livestock.md#Poultry lifecycle and hatchery`, `lat.md/livestock-systems.md#Nutrition and growth` / `#Species-specific husbandry` / `#Egg grading, cold chain and guardian-dog readiness`, `lat.md/crops.md#Crop development` (seasonal day length for crops, which contrasts with an indoor, fully controllable layer-house photoperiod), and `lat.md/enterprise-economics.md#Chains and sale paths`. Supporting docs: `lat.md/tools.md#Agent tools`, `lat.md/tool-catalog.md#Tool catalog`, `lat.md/simulation.md#Phase clock`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/finance-night.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/environmental-systems.md#Environmental readiness integration`, and the root `README.md`.
