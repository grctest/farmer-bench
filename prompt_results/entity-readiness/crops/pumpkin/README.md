# Pumpkin (`pumpkin`, "Pumpkins") — individual-entity readiness audit

- **Entity:** `pumpkin` field crop ("Pumpkins")
- **Prompt:** `prompts/plan-prompt/crops-09-pumpkin.md`
- **Output:** `prompt_results/entity-readiness/crops/pumpkin/`
- **Evidence base:** direct source reads of `src/farmbench/**` plus `lat.md/**`, `README.md`, `CHANGELOG.md` at the current tree. `lat` CLI / semantic search was unavailable; no cached knowledge-graph entries were treated as truth. No runtime probe, no `bun test`, no model provider.

## Overall verdict: **Partially functional**

The pumpkin entity has a broad, source-wired loop: catalog identity and the produce handling profile load, the strongest pollination effect reaches harvest value, hand-pick harvest is crew-gated and priced, frost injury and the produce cool-holding clock persist and price, and settlement enforces the strict contract gate. It is not fully functional because several advertised pumpkin-specific mechanics are absent or are not what the agent is told:

- agent-facing guidance says a no-contract pumpkin lot still sells at the 0.8x fallback, but the sale path refuses it (High);
- `hold_produce` accepts caller-declared cool conditions with no cooler prerequisite or out-of-band warning (Medium);
- pumpkin is absent from `WATER_STRESS_KY`, so the calibrated ET-deficit path does not apply to it (Medium);
- `get_field_status` publishes frost risk but no harvest-moisture/drydown projection before hand labour is booked (Medium);
- no pumpkin disease/spray window exists for leaf wetness and humidity (Medium).

## Results

### Technical support: **Partial (source-verified)**
Every stage has a live path except the gaps above and two Low drifts (dead `handHarvestHandling` branch; the 10 °C prompt figure versus the published 12 °C soil gate). No runtime path was re-probed, so "Executed" and "Repeatable" gates are only source-verified, never claimed as runtime success.

### Economic viability: **Not verifiable**
No fixed-seed 365-day pumpkin run was executed. The catalog `25,000 lb/ac × 4¢/lb` reference is a stale illustration, not realised revenue. Source shows grade, pollination shortfall, frost, chilling and rot all move the realised figure, but neither one seed nor the scripted reference proves profitability.

## Stage matrix

| # | Stage | Verdict | Key basis |
|---|-------|---------|-----------|
| 1 | Identity, catalog and discovery | **Fully functional** | `pumpkin` in `CROP_IDS`, catalog loads, produce profile, `pollination_dependent` cross-checked, final day 160 |
| 2 | Site and soil | **Functional with advisory gap** | soil/pH/trafficability/compaction/stone/rotation live; apiary adjacency only advisory |
| 3 | Nutrition | **Fully functional** | uptake shapes, fertilizer, N stress and fruit set, over-N, pH all live |
| 4 | Weather and climate | **Partially functional** | GDD/crusting/heat/frost/hail live; no pumpkin `WATER_STRESS_KY`; no pumpkin spray window |
| 5 | Management practices | **Functional (Low drift)** | interventions persist, hand-pick crew priced, bee hazard priced; `handHarvestHandling` branch has no caller |
| 6 | Planting calendar | **Fully functional** | window/optimum/slopes/final-day/coverage/void factor/replant all live; soil gate is 12 °C, not the prompt's 10 °C |
| 7 | Growth and monitoring | **Fully functional** | stand advance, stage aliases, flowering projection, pollination deficit published |
| 8 | Harvest timing | **Partially functional** | window/frost injury/moisture estimate live; no drydown forecast in field status |
| 9 | Harvest execution and grading | **Fully functional** | crew gate + per-acre labour cost, integer pounds, grade/bruise/frost stored, no combine requirement |
| 10 | Sale economics by grade | **Partially functional** | grade discounts and settled price at every outlet; strict contract gate contradicts the "not a hard gate" guidance |
| 11 | Storage | **Partially functional** | produce holding clock, chilling injury and rot→price live; holding conditions are caller-declared |
| 12 | Unsellable output | **Fully functional** | refusal matrix, zero payable, once-only disposal cost, invariants |
| 13 | Profit, invariants, repeatability | **Partially functional / economics not verifiable** | rotation 2 and pathogen memory durable in source; no 365-day run; no profitability claim |

## Top findings

1. **PK-01 (High)** Contract guidance says a no-buyer pumpkin lot sells at 0.8x "not a hard gate", but `CONTRACT_SALE_STRICT_CROPS` contains `pumpkin`, so `settledLotPriceCents` refuses the sale. `timing-curves.ts:1069-1073`, `market-sale-paths.ts:572-577`, `observability.ts:810-813`, `observability.ts:1935`.
2. **PK-02 (Medium)** `hold_produce` records arbitrary caller temperature/RH with no cooler prerequisite and no out-of-band warning. `tools/registry/storage.ts:2507-2600`.
3. **PK-03 (Medium)** `pumpkin` is missing from `WATER_STRESS_KY`; the Ky ET-deficit path falls back to the legacy generic water factor. `yield.ts:195-215`, `yield.ts:225-245`, `agronomy.ts:1944-1956`.
4. **PK-04 (Medium)** `get_field_status` publishes frost risk but not projected harvest moisture/drydown. `observability.ts:840-870`, `observe-views.ts:816-855`.
5. **PK-05 (Medium)** No `CROP_SPRAY_WINDOWS` entry for pumpkin, so humidity/leaf wetness never reaches a pumpkin spray gate. `pests.ts:1250-1282`.

## Files written

- `README.md`
- `stage-01-identity-catalog-discovery.md` … `stage-13-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`

## Enhancement pass

- **Original verdict -> enhanced verdict:** Partially functional -> **Partially functional** (no change).
- **Counts:** 7 confirmed / 1 corrected / 0 invalidated / 1 new.
- `PK-04` was corrected: `get_field_status` now publishes `predictedHarvestMoisture`, but for produce it is the catalog fruit-water band, not a weather-driven drydown (`observability.ts:1151-1160`, `w3-read-tools.ts:147-164`).
- New `NEW-01` (High): zoned pumpkin harvest bypasses the produce quality overlay, frost ceiling and holding-clock stamp.
- All other original findings `PK-01`..`PK-08` reproduce against the current tree. No runtime probe was authorized.
