# Verification record — flower grading line audit

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current-map files used for intent: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; domain intent from `crop-operations.md`, `crops.md`, `weather.md`, `enterprise-economics.md`, `finance.md`, `state-seams.md`, `state-model.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `scoring.md`, `tool-domains.md`, `invariants.md`. `plans/` and `deferred/` were not used for status.
2. `lat search` returned no results (no embedding key); direct reads were used. A case-insensitive search of `src/**/*.ts` and `catalog/data/**/*.json` for `flower_grading_line`, `florist`, `bouquet`, `cut_flowers`, `sunflower_flowers` returned zero matches.
3. Formed findings source-first from the current tree; prior audits were not consulted for status. Traced `TOOL_REGISTRY:578` → `providerVisibleTools:736` → `exportToolSchemas:802` → `availableToolsForState:714` → `validateToolArgs:39` → `normalizeToolArgKeys:325` → `invokeTool:832` → handler → engine → Night → observation → ledger/scoring → `assertStateInvariants:102`.
4. Ran caller searches for every named helper (`PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`, `advanceProcessingNight`, `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`, `gradedLotPriceCentsPerKg`, `gradedLotSaleGate`, `POSTHARVEST_LINES`, `processHarvestLot`, `advancePostharvestNight`, `pruneProcessedDays`, `advanceStoredCropQuality`, `settledLotPriceCents`, `GRADE_DISCOUNTS`, `sell_direct`, `sell_product`, `assertValueAddedState`). An unwired helper is reported as such.
5. Applied all seven gates per stage and wrote a per-stage evidence matrix with exact `file#symbol:line` and an evidence label per material claim.

## What was and was not done

| Item | Status |
|---|---|
| Read all non-test `lat.md/*.md`, README, CHANGELOG | Done |
| Source-first findings from current `src/` | Done |
| Exact `file#symbol:line` verification for every cited symbol | Done |
| `lat search` | Attempted; no results (no embedding key) |
| `bun test` | Not run (explicitly out of contract) |
| Full `check` chain | Not run (explicitly out of contract) |
| Live model provider | Not used |
| Public-dispatcher probe | Not authorized; runtime **not re-probed** |
| Source/test/catalog/config/`lat.md/` modification | None |
| `entity-readiness/README.md` or any other index | Untouched |
| Sibling audit folders | Untouched |

## Evidence labels

- **source-verified** — read directly from current `src/farmbench/**` or `catalog/data/**`.
- **committed-artifact** — dated snapshot (`lat.md/*.md`, root `README.md`, `CHANGELOG.md`, prompt) used for intent only.
- **runtime-probed** — none.
- **historical** — prior audit families, not used for status.

No material claim asserts runtime success. Source evidence is used only to establish absences, dead callers and unit mismatches (for example, `PROCESSING_LINES:38` has five non-flower lines and `finishedGoodPriceCentsPerKg:145` prices only those).

## Persona / frame used for arithmetic

Seed **1**, ruleset **standard**, shipped default `createRun` opening (no processing line installed), horizon 365 days / 1460 ticks. Seed-3 reference profitability is a whole-farm scripted result, not evidence for this line. No line-specific arithmetic is possible without a line profile.

## Trace boundary summary

- Tool surface: `tools/registry.ts#TOOL_REGISTRY:578`, `#TOOL_BY_NAME:635`, `#availableToolsForState:714`, `#providerVisibleTools:736`, `#exportToolSchemas:802`.
- Dispatch: `runner/dispatcher.ts#invokeTool:832`; `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry-types.ts#normalizeToolArgKeys:325`.
- Value-added: `engine/value-added-processing.ts#PROCESSING_LINES:38` (`cheese:39`, `butter:52`, `canning:65`, `freezing:88`, `curing:111`), `#buildProcessingLine:427`, `#processValueAddedBatch:503`, `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE:217`, `#gradedLotPriceCentsPerKg:239`, `#gradedLotSaleGate:257`, `#finishedGoodPriceCentsPerKg:145`, `#finishedGoodSaleGate:342`, `#advanceProcessingNight:732`.
- Postharvest/crop: `engine/postharvest.ts#POSTHARVEST_LINES:29`, `#processHarvestLot:370`, `#pruneProcessedDays:235`, `#advancePostharvestNight:532`; `engine/harvest.ts#harvestToInventory:538`; `engine/crop-quality.ts#advanceStoredCropQuality:935`.
- Pricing: `engine/market-sale-paths.ts#settledLotPriceCents:123`, `#GRADE_DISCOUNTS:46`; `engine/grade-discounts.ts#GRADE_DISCOUNTS:19`; `tools/registry/market-channels.ts#sell_direct:290`; `tools/registry/markets.ts#sell_product:639`; `engine/food-safety.ts#lotConsumptionBlock:437`.
- Observation/settlement: `engine/observe.ts#buildObservation:2280`; `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`; `engine/tick.ts#runTick:80`; `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#computeNav:757`, `#computeDetailedNav:1484`, `#scoreFarmRun:968`; `engine/state/invariants-extra.ts#assertValueAddedState:863`; `engine/state/invariants.ts#assertStateInvariants:102`.

## Verdict accounting

| Stage | Verdict |
|---|---|
| 1 Identity/catalog/discovery | Not functional |
| 2 Intake/capacity | Not functional |
| 3 Florist grading | Not functional |
| 4 Cooling/packing preservation | Not functional |
| 5 Bouquet option | Not functional |
| 6 Caller-proof pricing | Not functional |
| 7 Nightly decay/shelf life | Not functional |
| 8 Labour/energy/packaging | Not functional |
| 9 Observation/enabling tool | Not functional |
| 10 NAV/resale | Not functional |
| 11 Failure/recovery | Not functional |
| 12 Profit/invariants/repeatability | Not functional |

Overall: **Not functional**. Technical support: **not functional** (generic analog lines have no flower caller). Economic result: **not verifiable / not demonstrated** (no flower revenue or cost stack). Findings: Critical 3, High 4, Medium 4, Low 1.
