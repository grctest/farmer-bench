# Entity readiness audit — `sunflower_flowers`

**Entity:** `sunflower_flowers` field crop ("Ornamental/sunflower cut flowers" per prompt; catalog name "Ornamental sunflowers (cut stems)"). Distinct from oilseed `sunflower`.
**Prompt:** `prompts/plan-prompt/crops-17-ornamental-sunflower.md` (read in full).
**Output folder:** `prompt_results/entity-readiness/crops/ornamental-sunflower/` (this audit; the existing `.../sunflower/` folder is the separate oilseed audit and is not touched).
**Docs intent:** `lat.md/` (crops, crop-operations, flowers, catalog, catalog-domains, land-water, weather, nutrient-herd-detail, scheduler, machinery-labor, marketing-channels, events-markets, finance, enterprise-economics, tool-catalog, tool-domains, tool-plumbing).
**Source of truth:** current TypeScript tree under `src/farmbench` (direct reads + grep; `lat` CLI not installed).

## Overall verdict

**Partially functional** (technical support) — `sunflower_flowers` exists as a genuine, separate cut-flower id with its own catalog row, seed/plug SKUs, varieties, transplant programme, per-cut Celsius GDD, bloom-stage cut gate, bunch-denominated lots, florist grade ladder, cooler with nightly vase-life decay, florist demand settlement, cull outlet, paid disposal, shared-Sclerotinia rotation, and a live `fs25_boosted` pollination factor. Crucially, there is **no alias collapsing it into the oilseed `sunflower`** bushel/test-weight/self-heating logic. The same structural seams as cut flowers are incomplete: the cut-time cooling gate is not a capacity/physical link, rain/wind bloom damage does not reach the grade, no final-planting date, and Sclerotinia pressure is not published for the flower id.

**Economic viability: not established / likely negative at field scale** (source-derived arithmetic). The florist demand cap is 120–480 bunches per crop-year against a 5,400 bunch/ac yield ceiling and a 2,400-bunch cooler; premium revenue is capped far below cooler + labour cost. Cooler operating is ~1,710¢/day (~$17.10/day, ~$6,242/yr at the published 3.5 °C / 92.5% RH setpoints; `infrastructure-assets.ts:361-362,622-652`). Arithmetic from constants, not a runtime result.

No runtime probe was authorised: all runtime behaviour is **not re-probed**.

## Enhancement pass

Re-verified against the current tree (no runtime re-probe). Verdict unchanged: **Partially functional -> Partially functional** (technical) and economic viability still not established. Counts: **8 confirmed, 2 corrected, 0 invalidated, 3 new** findings. Corrections: OS-ECON-01 cooler operating (~$4,000/yr -> ~$6,242/yr) and OS-SCL-01 cited lines (`observability.ts:664-672` -> `:658-667`). New (shared root causes with cut-flowers): flowering-heat loss never reaches the grade, stale `predictedFloweringDay` after cut 1, and per-crop cooler-cost double count.

## Evidence base and classes
- **source-verified** — read in the current tree (file:symbol cited).
- **committed-artifact** — catalog JSON / lat.md intent.
- **historical** — prompt notes and pre-remediation absence claims.
- **runtime-probed** — none.

The prompt's opening premise ("`sunflower_flowers` does not yet exist in current source") is **historical and now false**: `CROP_IDS` includes `sunflower_flowers` (`src/farmbench/catalog/schemas.ts:60`) and a full row exists (`src/farmbench/catalog/data/crops/sunflower_flowers.json`). This matches the prompt's own note that "OS-02's absence premise is resolved". The absence claims are treated as prompt-drift, not current defects.

## Stage matrix

| # | Stage | Technical verdict |
|---|-------|-------------------|
| 01 | Identity, catalog, discovery — distinct from oilseed `sunflower` | Functional (naming drift); no alias collapse |
| 02 | Site and soil | Partially functional |
| 03 | Nutrition | Functional |
| 04 | Weather, pollination, bloom gate | Functional (rain/wind gap) |
| 05 | Management practices | Partially functional |
| 06 | Planting calendar | Partially functional (no prevented-planting date) |
| 07 | Growth and monitoring | Functional |
| 08 | Harvest timing | Partially functional |
| 09 | Harvest execution, stem/bunch units, quality | Functional |
| 10 | Sale economics by grade | Functional (bunch, not bushel) |
| 11 | Cold chain, decay, decay-to-price | Partially functional (no capacity/physical link) |
| 12 | Unsellable and failed output | Functional |
| 13 | Profit, invariants, repeatability | Partially functional / economics not viable |

## Top findings

1. **OS-ECON-01 (High, economic)** — florist demand cap 120–480 bunches/yr vs 5,400 bunch/ac yield and 2,400-bunch cooler: premium revenue cannot cover cooler + cut labour. `src/farmbench/engine/flower-enterprise.ts:28-29,219-234`; catalog yield; `infrastructure-assets.ts:346`.
2. **OS-COOL-01 (Medium)** — cut-time gate checks serviceability only; no capacity check, no `storageStructureId` stamp; post-harvest cooler failure invisible. `crop-completion.ts:1445-1486`; `crop-quality.ts:1253-1290`; `infrastructure-assets.ts:409-468,532-556`.
3. **OS-RAIN-01 (Medium)** — rain/wind bloom damage hardcoded to zero in the flower overlay. `crop-completion.ts:1440-1443`; `crop-quality.ts:875-884`.
4. **OS-SCL-01 (Medium)** — `sclerotiniaPressure` not published for `sunflower_flowers` though it shares the host group with `sunflower`/`dry_bean`. `observability.ts:664-672`; `crop-quality.ts:1624-1629`.
5. **OS-ALIAS-01 (Low)** — dried-flower value-added line accepts both flower ids as `inputAliases` and prices per kg; acceptable secondary seam but must not become the identity. `src/farmbench/engine/value-added-processing.ts:186-199,225-231`.

Full detail: `findings-and-fixes.md`. Method: `verification.md`.

## Files written
- `README.md`
- `stage-01-identity-catalog-discovery.md` … `stage-13-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
