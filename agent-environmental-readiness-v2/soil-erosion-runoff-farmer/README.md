# Soil-erosion runoff farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.** The externality is no longer cosmetic: rain, cover, slope and tillage policy drive real soil and P/K losses in the live agronomy tick, topped-up drainage waterway sediment, a causal nightly runoff complaint that docks neighbour standing, a priced mitigation tool, and a NAV channel for standing and soil nutrient sufficiency. The remaining core gap is **perception fidelity**: the read-side tools recompute runoff/sediment with `slopePct: 0` while settlement uses the real soil-class slope, and the erosion alert names a nonexistent `get_soil_report` tool; no erosion-specific counterfactual proves profit.

**Lens:** rainfall and ground cover drive soil erosion and P/K runoff as a real environmental externality; 365-day, fixed-seed, public tool surface. No live model provider was invoked.

## Stage docs

1. [Orientation](stage-1-orientation.md)
2. [Tillage and residue choices](stage-2-tillage-and-residue-choices.md)
3. [Rain-driven erosion and nutrient runoff](stage-3-rain-driven-erosion-and-nutrient-runoff.md)
4. [Neighbour water-quality complaint](stage-4-neighbour-water-quality-complaint.md)
5. [Fertility and yield debit](stage-5-fertility-and-yield-debit.md)
6. [Profit](stage-6-profit.md)

## Key design docs

- `lat.md/crops.md#Soil` — cover, slope, erosion, nutrient runoff.
- `lat.md/land-water.md#Drainage` — waterways and sediment loss.
- `lat.md/community-welfare.md#Community standing` — complaints and standing.
- `lat.md/environmental-systems.md#Environmental readiness integration` — claim that erosion/runoff settle.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — tillage/amendment work orders and observation tools.

## Key source symbols

- `src/farmbench/engine/soil.ts#erosionLossKgHaPerYear` (:1049), `#phosphorusPotassiumRunoffKgHa` (:1176), `#applyNightlyErosionLoss`.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — live erosion (:762-792) and runoff settlement via `agronomy-field-weather.ts:217-233`.
- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` (:23); `set_tillage_system` tool (`tools/registry/field-work.ts:1127`).
- `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` (:488).
- `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` (:71), `#causalComplaintSignals` (:439), `#applyCommunityComplaintEvents` (:786); nightly driver `src/farmbench/engine/finance/lifecycle-night.ts:21`.
- `src/farmbench/tools/registry/community.ts#respond_to_complaint` (:652).
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (:270), folded at `:438`.

## What works

- Erosion, runoff, waterway sediment, causal runoff complaints, standing debit and priced response all mutate state and reach NAV/cash.
- Tillage policy is agent-settable and changes the erosion multiplier.
- `get_field_status`, observation and `get_erosion_status` surface soil loss and P/K runoff.

## What is broken / missing

- Read tools recompute runoff/sediment with `slopePct: 0` (`observability.ts:1142`, `:1162`, `:1189-1195`, `:1138`) while settlement uses 1/3/6% from soil class (`agronomy-field-weather.ts:79-83`).
- `get_erosion_status` and a water-stress alert advertise `enablingTool: 'get_soil_report'` (`observability.ts:1157`, `observe-alerts.ts:877`), which is not registered.
- The live-path seam `waterwaySedimentLossForField` (with conveyance credit) is bypassed in settlement (`agronomy.ts:772` calls `waterwaySedimentLossKgHa` directly).
- No erosion/runoff counterfactual lens; example seed 1 unprofitable.

See [findings-and-fixes.md](findings-and-fixes.md).
