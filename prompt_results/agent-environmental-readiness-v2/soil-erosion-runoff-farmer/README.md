# Soil-erosion runoff farmer — agentic-readiness audit (batch-004, source-first)

**Overall verdict: MOSTLY READY, with an observation-fidelity gap.** Rain, cover, slope (from soil class) and tillage policy really drive soil and P/K loss; the runoff debit mutates pools, a causal `runoff` neighbour complaint damages standing, and lost topsoil reaches yield. The main defect is that the agent-visible runoff estimate uses `slopePct: 0`, so it disagrees with the settled value on sloping ground. A parallel `applyErosionSoilDebit` helper is dead.

**Lens:** rainfall × ground cover → soil erosion and P/K runoff as a real externality; 365-day fixed seed, public tool surface. No live model provider invoked. All claims are **source-verified** by direct reads; **no runtime probe was run**.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Tillage and residue choices](stage-2-tillage-and-residue-choices.md)
3. [Rain-driven erosion and nutrient runoff](stage-3-rain-driven-erosion-and-nutrient-runoff.md)
4. [Neighbour water-quality complaint](stage-4-neighbour-water-quality-complaint.md)
5. [Fertility and yield debit](stage-5-fertility-and-yield-debit.md)
6. [Profit](stage-6-profit.md)
7. [Findings and fixes](findings-and-fixes.md)

## Design docs read

`lat.md/crops.md` (Soil, Tillage strategy), `lat.md/land-water.md` (Drainage), `lat.md/community-welfare.md` (Community standing), `lat.md/environmental-systems.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source anchors

- `src/farmbench/engine/soil.ts#erosionLossKgHaPerYear`:1117, `#phosphorusPotassiumRunoffKgHa`:1250, `#applyErosionSoilDebit`:1302 (dead), `#applyNutrientFlux`:700.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`:68 — slope from soil class `:120-124`, cover `:249-251`, runoff `:297-317`, pond `:318-334`.
- `src/farmbench/engine/agronomy.ts` — erosion rate `:1006-1013`, waterway sediment `:1014-1024`, nightly soil loss `:1028-1036`, persisted `erosionLossKgHa` `:1072`, `soilLostKgHa` `:1480-1485`.
- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`:23; `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS`:109, `#causalComplaintSignals`:721, `#complaintStandingDelta`:179.
- `src/farmbench/engine/observe-views.ts` — field view `soilLostKgHa`:1795, `runoffPKgHa/runoffKKgHa`:1798-1809 (uses `slopePct: 0`), `erosionLossKgHa` mirrored in `tools/registry/observability.ts:600`.

## What works
Five published tillage systems are reachable via `set_tillage_system` (`tools/registry/field-work.ts:1177`); no-till forbids till/plow (`tillage-policy.ts:75-83`); erosion multiplies by the policy factor (`agronomy.ts:1012`).

## What is broken or missing
`buildObservation`'s runoff numbers hard-code `slopePct: 0` (`observe-views.ts:1803`) while settlement derives slope from soil class (C=6%, B=3%, else 1%). `applyErosionSoilDebit` (`soil.ts:1302`) has no production caller; the live path uses a private `applyNightlyErosionLoss` (`agronomy.ts:728`). No lens-specific profitability proof exists (published seed 1 is unprofitable).
