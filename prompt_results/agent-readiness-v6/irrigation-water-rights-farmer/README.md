# 27 — Irrigation and water-rights farmer: audit index

- Prompt: `prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`
- Evidence: `seed=not re-probed (source-only audit)`, `rulesetId=single mode (README)`, `opening scenario=not re-probed`, `horizon=365 days`
- Runtime: **not re-probed** (no tests/scripts/providers). Claims labelled **source-verified**, **committed-artifact**, or **historical**.
- Overall verdict: **Partially functional**
- Technical support: **Partially functional** — rights purchase, feasibility gates, work-order scheduling/fertigation booking, frost Night resolution, winterise/burst recovery, and soil/yield settlement are source-wired with live callers, but VRI pumped-vs-effective accounting, caller-supplied growth stage/uniformity, and right re-purchase cap reset fail their gates.
- Economic viability: **Not established** — no persona-specific 365-day run is recorded; energy is genuinely charged per pumped mm, but effective-water credit can be caller-inflated and VRI cannot save pumped volume, so source arithmetic cannot prove profit. Reference-year results are generic and unprofitable seeds 1–3 (**committed-artifact**, `README.md`).

## Documents

| Stage (§3) | File | Gate verdict |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partially functional |
| 2 Rights | `02-rights.md` | Partially functional |
| 3 Scheduling | `03-scheduling.md` | Partially functional |
| 4 Precision water | `04-precision-water.md` | Partially functional (F27-01) |
| 5 Frost and winter | `05-frost-and-winter.md` | Fully functional (source-level) |
| 6 Settlement | `06-settlement.md` | Partially functional |
| 7 Profit | `07-profit.md` | Not verifiable (economics) |
| Findings | `findings-and-fixes.md` | F27-01…F27-05 (F27-01 still reproduces) |
| Verification | `verification.md` | Caller/dispatcher checks |

## §1 coverage

Read: `README.md`, `CHANGELOG.md`, `lat.md/land-water.md` §§Water rights/Irrigation hazards and frost/Irrigation timing/Farm utilities/Water operations (+ Drainage), `lat.md/crops.md` §§Soil/Crop development/Yield and harvest, `lat.md/weather.md` §§Daily weather/Forecasts/Field weather/Work windows, `lat.md/crop-operations.md` §§Nutrient uptake and settlement/Hauling and storage/Valuation and moisture, `lat.md/finance.md` §§Ledger/Night settlement, `lat.md/scoring.md` §§NAV and outcomes, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` §§Work-order variants/System tool groups, `lat.md/tool-domains.md` §§Schema fallbacks/Argument normalization. `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` do not exist as direct files in this checkout.

## Headline findings

- **F27-01 (High, still open):** `applyIrrigateCompletion` charges water rights and energy on the full pumped `appliedMm`, while soil credit is the acreage-weighted VRI-effective mm × stage/uniformity delivery factor — at VRI factor 0.5 the field receives half the paid water, and VRI can never save pumped volume/rights.
- **F27-02 (Medium):** Re-buying a water right for the same field replaces the right and resets `usedMl` to 0 (`acquireWaterRight` filters the prior right), bypassing the annual cap mid-year by repurchase.
- **F27-03 (Medium):** Caller-supplied `growthStage` and `uniformityPct` ride the irrigate work-order effect and override persisted stand/pivot state at settlement (peak stage 1.5× + uniformity 100% inflate effective water without pumping it); `inspect_pivot` also records caller meter readings and restores uniformity to 95 for free.

Top finding: F27-01 at `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` / `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`.
