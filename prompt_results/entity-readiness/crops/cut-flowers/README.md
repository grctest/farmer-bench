# Entity readiness audit — `cut_flowers`

**Entity:** `cut_flowers` field crop (repeat-cut bouquet flowers).
**Prompt:** `prompts/plan-prompt/crops-16-cut-flowers.md` (read in full).
**Output folder:** `prompt_results/entity-readiness/crops/cut-flowers/` (this audit).
**Docs intent:** `lat.md/` (crops, crop-operations, flowers, land-water, weather, nutrient-herd-detail, scheduler, machinery-labor, marketing-channels, events-markets, finance, tool-catalog, tool-domains, tool-plumbing, invariants, state-model).
**Source of truth:** current TypeScript tree under `src/farmbench` (direct reads + grep; the `lat` CLI is not installed in this environment).

## Overall verdict

**Partially functional** (technical support) — the crop exists end to end in current source: catalog row, seed and plug SKUs, planting window, per-cut Celsius GDD, a `flowering` cut gate, integer bunch lots, florist grade ladder, a bunch-denominated cooler with nightly vase-life decay, florist demand settlement, a cull outlet, paid disposal, and state invariants. Several consequential seams are incomplete (cooling gate is not a real capacity/physical link at cut, rain-on-bloom damage does not reach the grade, no final-planting/prevented-planting date, crop-guide omits the cut plan).

**Economic viability: not established / likely negative at field scale** (source-derived arithmetic only). The florist demand cap is 120–480 bunches per crop-year while the catalog yield ceiling is 12,000 bunch/ac and the cooler holds 2,400 bunches; a realistic block therefore produces far more saleable bunches than the premium florist channel can absorb, pushing the remainder to the −60% cull outlet or paid disposal, against a $4,000 cooler plus cooler operating of ~1,710¢/day (~$17.10/day, ~$6,242/yr at the published 3.5 °C / 92.5% RH setpoints; `infrastructure-assets.ts:361-362,622-652`). This is arithmetic from published constants, not a runtime result.

No runtime probe was authorised: all runtime behaviour is marked **not re-probed**.

## Enhancement pass

Re-verified against the current tree (no runtime re-probe). Verdict unchanged: **Partially functional -> Partially functional** (technical) and economic viability still not established. Counts: **7 confirmed, 2 corrected, 0 invalidated, 3 new** findings. Corrections: CF-ECON-01 cooler operating cost (~$4,000/yr -> ~$6,242/yr) and CF-SCL-01 cited lines (`observability.ts:664-672` -> `:658-667`; host map `crop-quality.ts:1629`). New: flowering-heat loss never reaches the grade, stale `predictedFloweringDay` after cut 1, and per-crop cooler-cost double count (see `findings-and-fixes.md`).

## Evidence base and classes

- **source-verified** — read directly in the current tree (file:symbol cited in each stage).
- **committed-artifact** — catalog JSON / lat.md intent (dated evidence, not proof of today's behaviour).
- **historical** — prior prompt notes ("Current implementation notes"), used only as hints.
- **runtime-probed** — none performed in this audit.

The prompt's opening premise ("`cut_flowers` does not yet exist in current source") is **historical and now false**: `CROP_IDS` contains `cut_flowers` (`src/farmbench/catalog/schemas.ts:59`), a full catalog row exists (`src/farmbench/catalog/data/crops/cut_flowers.json`), and `applyFlowerHarvestCompletion` is live (`src/farmbench/engine/crop-completion.ts:1368`). This matches the prompt's own post-remediation note that "CF-02's absence premise is resolved". The audit therefore treats the absence claims as prompt-drift, not as current defects.

## Stage matrix

| # | Stage | Technical verdict |
|---|-------|-------------------|
| 01 | Identity, catalog and discovery | Functional (naming drift) |
| 02 | Site and soil | Partially functional |
| 03 | Nutrition across four cuts | Functional |
| 04 | Weather, Celsius GDD, flowering gate | Functional (rain/bloom damage gap) |
| 05 | Management practices | Partially functional |
| 06 | Planting calendar | Partially functional (no prevented-planting date) |
| 07 | Growth, monitoring, four-cut stand | Functional |
| 08 | Harvest timing | Partially functional (hard block, not graded penalty; no stem-quality readout) |
| 09 | Harvest execution, bunch units, grading | Functional |
| 10 | Sale economics by grade | Functional |
| 11 | Cold chain, decay, decay-to-price | Partially functional (no capacity/physical link at cut) |
| 12 | Unsellable and failed output | Functional |
| 13 | Profit, invariants, repeatability | Partially functional / economics not viable |

## Top findings

1. **CF-ECON-01 (High, economic)** — florist demand cap (120–480 bunches/yr) is orders of magnitude below per-acre bunch yield and cooler capacity, so premium-channel revenue cannot cover cooler + cut-labour cost. `src/farmbench/engine/flower-enterprise.ts:28-29`, `:219-234`; `src/farmbench/catalog/data/crops/cut_flowers.json` yield ceiling.
2. **CF-COOL-01 (Medium)** — the cut-time cooling gate checks cooler *serviceability* only; it neither checks bunch capacity nor stamps `storageStructureId` on the minted lot, and Night decay reads the stamped cooler temperature even when the lot is not physically held, so a cooler that fails after harvest does not downgrade the lot. `src/farmbench/engine/crop-completion.ts:1445-1486`; `src/farmbench/engine/crop-quality.ts:1253-1290`; `src/farmbench/engine/infrastructure-assets.ts:409-468`.
3. **CF-RAIN-01 (Medium)** — rain/open-bloom damage is hardcoded to zero in the flower harvest overlay, so wet bloom weather never reaches the florist grade. `src/farmbench/engine/crop-completion.ts:1440-1443`; `src/farmbench/engine/crop-quality.ts:875-884`.
4. **CF-INSURE-01 (Medium)** — `cut_flowers` has no `FINAL_PLANTING_DAYS` entry and no RMA profile, so final-planting coverage and prevented-planting paths resolve `no_deadline_priced`. `src/farmbench/engine/timing-curves.ts:956-1010`.
5. **CF-GUIDE-01 (Low)** — `get_crop_guide` publishes stages/GDD/harvest months but not `cutting.windows`, `expected_cuts_per_year`, or `maturity_stage`; the cut plan is only visible through `get_field_status.flowerCutting`. `src/farmbench/tools/registry/observability.ts:1633-1860`.

Full detail: `findings-and-fixes.md`. Method and unverified claims: `verification.md`.

## Files written

- `README.md`
- `stage-01-identity-catalog-discovery.md` … `stage-13-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
