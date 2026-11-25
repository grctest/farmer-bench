# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year punish pushing through mud and reward patience, or is trafficability cosmetic?

## What works

- Costs are real and reach cash/NAV: mud/frozen wear debits `repairs` and fuel debits `fuel`, both credited to `cash` (`scheduler/index.ts#postWorkOrderCosts:1155-1194`); machine condition feeds the NAV machinery basis (`lat.md/scoring.md#NAV and outcomes`).
- Scoring is dual-basis and reconciled (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`), so a wear-driven condition loss is not invisible.
- The published reference artifact `docs/reference/scripted-year-baseline.json` now records profitable seeds 2/3 (+883,993 / +1,511,275 cents) and an unprofitable seed 1 (−470,673 cents); `bun run reference:check` verifies published flags against recomputed profit (root `README.md:3-7`).

## What is broken / missing for an agent

- **No trafficability counterfactual or driver exists.** `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES` covers `structure_condition`, `soil_fertility`, `compaction_stone`, `standing`, `honey_grade` (`:6-12`) — none exercises trafficability, mud wear or a patient-vs-forced arm. `scenario-library.ts` and `lifecycle-drivers.ts` have no `trafficability`/`mud` driver. `runner/scripted.ts` only reads `trafficable` as a guard (`:581,626,861`).
- Seed 1 remains unprofitable, so a trafficability-smart policy cannot be shown to "win" the fixed-seed year even though it can shave costs. The persona's skill is unscored (F-47-01).

## How to fix

Add a `trafficability_response` lifecycle driver with patient vs forced arms on seed 1: force a planting or till order on the wettest available field in the forced arm and schedule only on trafficable days in the patient arm; assert `patientNav > forcedNav` and publish the NAV band in `docs/reference/scripted-year-baseline.json` and `mechanicBands`. Add a metamorphic relation "wetter soil → lower NAV for identical work" and wire it into `bun run reference:check`.

**Docs:** `lat.md/scoring.md#NAV and outcomes`, `lat.md/runner-scripts#Lifecycle drivers`, `lat.md/agent-readiness.md#Environmental-effect prompts`.
