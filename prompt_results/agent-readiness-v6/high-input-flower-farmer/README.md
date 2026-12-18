# Audit index — The high-input premium flower farmer (protected, irrigated, contracted stems)

**Audit target:** `prompt_results/agent-readiness-v6/high-input-flower-farmer/`
**Prompt:** `prompts/scenario-prompts/94-high-input-flower-farmer.md`
**Method:** source-verified re-audit of the current `src/farmbench` tree plus the non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`. No tests, no live model/provider, no fixed-seed dispatcher probe. Prior reports are treated as **historical leads only**.

## Persona and evidence frame (recorded in every stage document)

| Parameter | Recorded value | Basis |
|---|---|---|
| Seed | `--seed 1` (recorded; **not exercised**) | Prompt example fixed seed. Runtime probing was not authorized, so no seed-specific outcome is claimed; decisive source arithmetic is seed-independent. |
| Ruleset | `realism_v1`; 1 m cells, zones + grid enabled | `src/farmbench/engine/run-config.ts#rulesetDefaults` (`rulesetId: 'realism_v1'`, line 233) and `#SPATIAL_DEFAULTS` (line 82); `lat.md/spatial-realism.md`. |
| Opening scenario | Default opening: owned field `F-001`, **40 acres**, two ~20-acre strip zones, cash `10_000_000` cents | `src/farmbench/engine/scenario.ts#buildOpeningFarm` (`acres: 40`, line 710), `#STARTING_CASH_CENTS` (line 82), `#buildOpeningStripZonesForField`. |
| Active domains | Crop/field_work, apiary (bought/rented hives), markets, finance, storage, infrastructure, climate/opt-in advanced seams present in state as built | Registry domain assembly (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`); persona chooses to activate apiary/protected/climate domains. |
| Horizon | 365 days / one scored crop year (1,460 ticks at 4 phases/day) | `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; `lat.md/scoring.md`. |
| Probe status | **Runtime behavior not re-probed.** No `bun test`, no dispatcher probe, no live model. | Operator constraint. All findings are **source-verified** or **historical**; committed artifacts are dated evidence, not proof of today's behavior. |

## Overall verdict

**Partially functional.** Technical support is substantially present end-to-end on current source — orientation, flower transplants, protected structures and greenhouse climate, irrigation/fertigation, bloom pollination, repeat-cut grading/cold chain, and florist settlement all have live registry entries, engine mutations, ledger postings, invariants and observations — but two material mechanics are incomplete (see `FL-01`, `FL-02`), so not every applicable gate passes. Economic viability is **not verifiable**: a source-only audit may reconcile the cost stack against the published bunch economics, but it cannot establish that a seed-1 365-day persona run reaches a profit, and no generic reference profitability is substituted for persona profitability.

| Result | Verdict | Note |
|---|---|---|
| Technical support | **Partially functional** | All eight stages are exposed and source-reachable; `FL-01` (dead direct bloom-heat grade haircut) and `FL-02` (standing unpriced at two florist outlets) prevent "fully functional". |
| Economic viability | **Not verifiable** | No runtime probe authorized; costs and ceiling revenue are source-derived only, and quality/weather/settlement determine realized cash. |

## Stage verdicts

| Stage | Verdict | Decisive reason |
|---|---|---|
| 1 — Orientation | **Fully functional** | All five reads are registered, provider-visible and phase-`*`; covered acres, flower compatibility, bloom alerts and next enabling tools are observable (`get_climate` shows regime, not greenhouse humidity — `FL-03`, Low). |
| 2 — Transplants | **Fully functional** | Both flower ids in `TRANSPLANT_CROPS`; batch raised, bound to a real work order, consumed once with establishment bonus; no helper silently plants. |
| 3 — Protection and climate | **Fully functional** | Capital/NAV structure, frost buffer, nightly energy, `enable`/`climate` vent/heat/closed, humidity drift and fault recovery all live. |
| 4 — Irrigation and fertility | **Fully functional** | Work orders, scheduler activation, completion settlement and state-derived water/fert charges are live; caller labels echoed as ignored. |
| 5 — Bloom pollination | **Partially functional** | Flower pollination factors are live and change yield; `FL-01` leaves the direct florist-grade hot-day haircut dead; `FL-04` (Low) omits flowers from the apiary bloom-bonus table. |
| 6 — Cutting and grading | **Fully functional** | Repeat-cut windows, whole-field/zoned parity, bunch units, grade minting, capacity, cooling energy and dated shelf life are live. |
| 7 — Cooling and florist contracts | **Partially functional** | Cooling gate, cold chain, caller-price rejection, one-time cash posting and receivables are live; `FL-02` leaves standing unpriced at `settle_florist_demand` and the recurring-florist specialty branch. |
| 8 — Profit and payback | **Not verifiable** | Source arithmetic only; no 365-day run probed, so no payback claim. |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 2 | `FL-01`, `FL-02` |
| Low | 2 | `FL-03`, `FL-04` |

Every finding carries an exact file/symbol fix and positive/negative regression scenarios in [`findings-and-fixes.md`](findings-and-fixes.md).

## Stage documents

1. [`01-orientation.md`](01-orientation.md)
2. [`02-transplants.md`](02-transplants.md)
3. [`03-protection-and-climate.md`](03-protection-and-climate.md)
4. [`04-irrigation-and-fertility.md`](04-irrigation-and-fertility.md)
5. [`05-bloom-pollination.md`](05-bloom-pollination.md)
6. [`06-cutting-and-grading.md`](06-cutting-and-grading.md)
7. [`07-cooling-and-florist-contracts.md`](07-cooling-and-florist-contracts.md)
8. [`08-profit-and-payback.md`](08-profit-and-payback.md)

## Resolved since prior audit (not open)

Checked against current `src/farmbench`; these must **not** be re-reported as open:

- **`HI-05` resolved** — `src/farmbench/engine/bees.ts#CROP_POLLINATION` carries both `cut_flowers` and `sunflower_flowers` with hive density 0.5/ac and sensitivities `light`/`fs25_boosted`; `requiredHivesPerAcre`, `pollinationSensitivity` and `canonicalPollinationFactor` (a live caller of `pollinationFactor` in `agronomy.ts`, `crop-completion-harvest.ts` and `observe-views.ts`) make a placed hive change flower yield at both the flowering tick and harvest. `bloomSprayHiveRisk` has live callers in `work-order-label-checks.ts`, `registry/observability.ts`, `observe-alerts.ts` and `foundation.ts`.
- **`HI-06`, `HI-04`, `AUD-03` resolved** — flower crop ids, `FLOWER_GRADES`, `isFloristProgramme`, repeat-cut settlement and the bunch-only sale gates are present in current source (`flower-contract.ts`, `specialty-contracts.ts#isFloristProgramme`, `market-sale-paths.ts#bushelOnlyLotBlock`, `crop-completion.ts#applyFlowerHarvestCompletion`).
- **`AUD-02` (prompt-listed as still open) is also resolved in current source** — `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` now has `cut_flowers` and `sunflower_flowers` keys (lines 657–674), and `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` routes both ids to those keys (lines 1776–1777). `flower-quality.ts#flowerHarvestGrade` reads the flower heat rule. The *residual* dead path is tracked separately as `FL-01` at its current owner (`crop-quality.ts#harvestQualityOverlay`), not as a re-report of `AUD-02`.
- Prompts' invented-symbol warning honored: no `premiumStemGrade`, `flowerPollinationContract`, `floristStandingAgreement`, `flowerCoolerLine` or `manageFlower` is cited.

## Source maps consulted

`lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/spatial-realism.md`, `lat.md/spatial-internals.md`, `lat.md/precision-agronomy.md`, `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/validity.md`, root `README.md` and `CHANGELOG.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was used as current implementation evidence.
