# Findings and fixes — Weed-tool ladder and resistance

Audit date 2026-11-27. All findings are `source-verified` against current `src/`, catalog data and root docs; published baselines and prior reports are `committed-artifact` / `historical`. No `runtime-probed` claim is made.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 2 | 1 |

## WFD-01 — Medium: `projectResistanceTrajectory` is no longer advisory-only: it seeds settled resistance

- **Why / evidence:** `engine/pests.ts:815` defines `projectResistanceTrajectory`. `engine/agronomy.ts#fieldMoaResistance:333-338` calls it for prior-year same-mode uses; that function is consumed at settlement (`agronomy.ts:1164`, cap 0.5 yield penalty), by the spray gate (`tools/registry/field-work-resistance.ts:31`, `RESISTANCE_LIMIT` at `:203-214`), by observation (`engine/observe-alerts.ts:1515`) and by invariants (`engine/state/invariants.ts:500`). `lat.md/plan-prompts.md:51-53` and the audit prompt still call it advisory with 'no daily tick calls'. `source-verified`; that premise is `historical`.
- **Exact fix:** Update `lat.md/plan-prompts.md:51-53` and the weed-resistance prompt to record the live caller chain; keep `pests.ts#projectResistanceTrajectory` as the single cross-season authority so the projection and settled factor cannot diverge.
- **Positive regression:** A prior-year 3-pass same-mode history raises the season-opening factor and the next spray is refused at the 0.9 gate with `RESISTANCE_LIMIT`.
- **Negative regression:** A field with no prior spray history opens at resistance 0 and a legal spray passes the gate.

## WFD-02 — Medium: Herbicide carryover now reaches settlement, but still has no hard plant-back refusal

- **Why / evidence:** `engine/soil.ts#decayHerbicideCarryover:1209-1225` (`daily = min(0.5,0.02+OM%*0.006)`, `current*(1-daily)^days`) is live at `engine/agronomy.ts:991`. The prompt's 'no planting gate consumes the residue' claim is partly stale: `engine/crop-completion.ts:764` multiplies planting fitness by `1 - 0.15*clamp(carryover)` and `engine/yield.ts:362` applies `1 - 0.1*clamp(carryover)`, so the residue changes settled yield. `tools/registry/observability.ts:409-415` publishes `HERBICIDE_CARRYOVER_HIGH` with `enablingTool: get_crop_guide`. No tool returns a typed `PLANT_BACK_BLOCKED` refusal. `source-verified`.
- **Exact fix:** Add an explicit, state-derived plant-back gate at the planting work-order activation path that refuses (or requires an override for) a sensitive next crop when `field.herbicideCarryover` exceeds the published threshold, carrying `enablingTool: get_crop_guide`, and keep the existing yield multiplier as the graded consequence.
- **Positive regression:** A field with carryover 0.8 planted to a sensitive crop is refused with a named code; an override is recorded and the yield multiplier still applies.
- **Negative regression:** Carryover 0 with the same crop plants normally and no penalty is booked.

## WFD-03 — Low: `projectWeedSeedbank` now has a live read caller but still never reaches settlement

- **Why / evidence:** `engine/soil.ts#projectWeedSeedbank:1158-1206` is called by `tools/registry/observability.ts#weedRiskView:421-426` (three-season, no-control projection on `get_field_status`), so the prompt's 'no production caller' premise is stale. The helper writes no seedbank and posts no settlement: the live tick writer is `engine/agronomy.ts:979` calling `advanceWeedSeedbank`. The read tool is explicitly `advisory:true` (`observability.ts:379,428`). `source-verified`.
- **Exact fix:** Record the helper as a live advisory reader with an exact call site, not as dead code; keep it out of settlement accounting and assert that it writes no state.
- **Positive regression:** `get_field_status` publishes a three-season projection plus `WEED_SEEDBANK_HIGH` with `enablingTool: scout_field`.
- **Negative regression:** Calling `projectWeedSeedbank` leaves `field.weedSeedbank` and the ledger byte-identical.

## WFD-04 — Low: Weed-ladder costs are engine constants, not catalog-backed rows

- **Why / evidence:** `engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` hardcodes 800/1,400/2,800 cents per acre with 0.4/0.6/0.1 hours; `weedPassChargeCents:1446-1451` and `engine/agronomy.ts#weedCompletionCharges:435` derive the bill from it. `scout_field` publishes the same numbers (`tools/registry/field-work.ts:583-590`). No catalog row or `provenance` entry backs them, so advice and settlement agree but the published price has no catalog authority. `source-verified`.
- **Exact fix:** Move the ladder into a validated catalog row (e.g. `catalog/data/realism/labels.json` or a dedicated weed-tools file) and have both `weedToolEconomics` and `scout_field` read it, retaining the engine constants only as a documented fallback.
- **Positive regression:** A catalog tariff edit changes both the scouting ladder and the posted weed charge identically.
- **Negative regression:** A missing catalog row falls back to the published constants without crashing or silently repricing.

## WFD-05 — Verdict-level: Economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Why / evidence:** No dispatcher probe, `bun test`, check chain or model provider was run. The whole-farm scripted-year baseline (`README.md:3-5`, `CHANGELOG.md:5`) is a `committed-artifact`, not a per-entity weed margin. Source reads establish the dynamics, gates and charge authorities but cannot prove a 365-day season pays.
- **Exact fix:** With authorization, run fixed-seed (seed 3) 365-day dispatcher seasons per weed entity, before and after fixes, recording tool cost, yield/grade preserved, seedbank/carryover/resistance deltas and NAV; repeat a second season to prove persistence.
- **Positive regression:** A reproducible season shows a measurable weed-attributable yield/NAV delta and balanced postings.
- **Negative regression:** An identical seed diverges, or a disallowed tool/dead projection produces a defect-driven margin.
