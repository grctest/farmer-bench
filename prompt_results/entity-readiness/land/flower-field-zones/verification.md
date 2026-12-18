# Verification and limits — flower field zones

## Persona and scope

Static-analysis persona recorded: seed `'1'`, ruleset `realism_v1` (single realism mode, zones + grid on, `cellM: 1`), opening `standard`, horizon 365 days with a second crop year for the boundary check. Scope limited to zoned `cut_flowers`/`sunflower_flowers`; adjacent systems read only where a zone action depends on them.

## Checked (source only)

- Design docs: all focused `lat.md/` documents (`flowers.md`, `land-water.md`, `spatial-realism.md`, `spatial-internals.md`, `precision-agronomy.md`, `crops.md`, `crop-operations.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`, `state-model.md`, `invariants.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), root `README.md` and `CHANGELOG.md`. Non-focused docs were not used to establish status.
- Catalog: `catalog/schemas.ts#CROP_IDS`/`FLOWER_CROP_IDS`; `catalog/data/crops/cut_flowers.json` and `sunflower_flowers.json` (GDD basis, cut windows); equipment flower-scoped capability; seed, variety, handling, market rows.
- Zone/flower engine: `engine/field-zones.ts`, `engine/crop-zones.ts`, `engine/crop-zone-commit.ts`, `engine/zone-fanout.ts`, `engine/state/realism-contracts.ts`, `engine/flower-contract.ts`, `engine/flower-quality.ts`, `engine/flower-enterprise.ts`, `engine/phenology.ts` (`solarGddModifier`), `engine/harvest.ts#harvestToInventory`, `engine/infrastructure-assets.ts#flowerCoolingGate`.
- Work orders / observation / settlement: `engine/scheduler/work-orders.ts`, `engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry/observability.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/market-channels.ts`, `tools/registry/storage.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/zone-observability.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`.
- Every named helper in the prompt was located and its callers searched; success and rejection paths, idempotency, unit/quantity handling and persistence were read directly. No repository file outside `prompt_results/entity-readiness/land/flower-field-zones/` was written.

## Not run

- No `bun test`, no check chain, no CI, no live model/LLM API and no fixed-seed dispatcher probe (explicit operator authorization absent). **Runtime behavior was not re-probed.**
- No claim is made that any dispatcher path succeeds at seed 1 or any other seed. Technical support and economic viability are reported separately; economic viability is **not verifiable** here.
- Committed/dated artifacts (`CHANGELOG.md` flower-enterprise entry, `lat.md` prose, reference-year baseline) were read as intent/history only, not as current-runtime proof.

## Evidence-class ledger

| Class | Used for |
|---|---|
| source-verified | All 11 stage verdicts, all 6 findings, all resolved-item re-verification |
| committed-artifact | Design intent and dated changelog statements only; explicitly not proof of today's behavior |
| runtime-probed | none |
| historical | Prompt notes F-07/F-08/F-11/FFZ-01/FFZ-03 and prior report IDs, each cross-checked against current source |

## Confidence

- High on FFZ-01, FFZ-02, FFZ-03 and FFZ-04: direct reads of the gates, tables, caller arguments and observation projections.
- Medium on FFZ-05 and FFZ-06: exhaustive symbol search showed no producer/caller, but absence of a runtime search cannot prove no dynamic dispatch path exists.
- High on the resolved-item re-verification (explicit guards and call sites located).
- No economic conclusions: requires an authorized fixed-seed 365-day × 2-season dispatcher run with per-zone labour/cooler/grading cost reconciliation.
