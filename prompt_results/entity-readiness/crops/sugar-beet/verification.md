# Verification — sugar-beet grower

## What this audit did

- Read the full prompt `plan-prompt/crops-13-sugar-beet.md`.
- Read every non-test markdown file directly under `lat.md/` (excluded `lat.md/tests/**`
  and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Used
  `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current map;
  did not use `plans/` or `deferred/` for status.
- Formed findings source-first from current `src/`; consulted prior audits only after
  findings were formed, solely to preserve IDs (`agent-readiness-v4/root-crop-storage-farmer`).
- Followed every stage-3 item and the §4 trace chain: `TOOL_REGISTRY` →
  `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` →
  `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
  scheduler/Night → observation → ledger/scoring → invariants.
- Wrote only to `entity-readiness/crops/sugar-beet/`. No sibling folder, source, test,
  catalog, config or `lat.md/` file was modified. No web/network was used.

## What this audit did NOT do

- No dispatcher probe was authorized: **runtime behavior was not re-probed**. No claim
  of runtime success appears anywhere in these documents.
- Did not run `bun test`, `bun run check`, any live provider, or any script that mutates
  committed artifacts.
- Did not infer crop profitability from the scripted reference or from a single seed.
  Economic result is **Not verifiable**.

## Evidence labels used

| Label | Count of material claims | Meaning |
|---|---|---|
| source-verified | all engine/tool claims | Read from current `src/` at file:line. |
| committed-artifact | reference profit figures, seed-3 context | Dated file evidence (README.md, CHANGELOG.md, reference artifact). |
| historical | finding-ID cross-refs (RC4/RC8b/NEW-5) | Prior audit used only to preserve IDs. |
| runtime-probed | **0** | No probe performed. |

## §4 symbol coverage

Every symbol named in the prompt was opened and its caller status established.

| Symbol (prompt §4) | Location | Caller / status | Evidence |
|---|---|---|---|
| `loadCropCatalog`, `findCropDefinition` | `catalog/crops.ts:10,165` | live catalog resolution | source-verified |
| `CROP_IDS` | `catalog/schemas.ts:43,56` | includes `sugar_beet` | source-verified |
| `seedPopulationForCrop` | `catalog/seed-populations.ts:207` | 55k/0.65 load; metadata conflict SB-09 | source-verified |
| `SPECIALTY_PROGRAMME_TERMS` | `engine/specialty-contracts.ts:584` | specialty terms exist; coop channel in markets.json | source-verified |
| `PLANTING_SLOPES` | `engine/timing-curves.ts:34` | sugar_beet optimum DOY 100 | source-verified |
| `soilTemperatureGate` | `engine/timing-curves.ts:179` | called `crop-zones.ts:330` (5 °C drift SB-06) | source-verified |
| `FINAL_PLANTING_DAYS` | `engine/timing-curves.ts:744` | 130; consumed `crop-completion.ts:508` | source-verified |
| `CONTRACT_GATED_CROPS` | `engine/timing-curves.ts:798` | consumed `crop-completion.ts:953` | source-verified |
| `contractSettlementMode` | `engine/timing-curves.ts:813` | live at harvest (SB-11 invisible) | source-verified |
| `CONTRACT_FALLBACK_FACTOR` | `engine/timing-curves.ts:822` | applied `crop-completion.ts:955` | source-verified |
| `createCropStand` | `engine/phenology.ts:202` | 1,550 GDD / 4.4 °C base | source-verified |
| `WATER_STRESS_KY`, `waterStressFactor` | `engine/yield.ts:195,89` | sugar_beet overall 1.0; Ky via `agronomy.ts:132` | source-verified |
| `applyCropNutrientUptake` | `engine/crop-nutrients.ts` | called `agronomy.ts:754` | source-verified |
| `cumulativeBetaUptake` | `engine/nutrient-demand.ts:536` | live in uptake shape | source-verified |
| `rotationPathogenPressure` | `engine/crop-quality.ts:567` | called `:359` | source-verified |
| `sugarBeetQuality` | `engine/crop-quality.ts:140` | called `:413`; not published to agent (SB-01) | source-verified |
| `sugarBeetStorability` / `rootHoldingDays` | `engine/crop-quality.ts:251,178` | live; condition-blind (SB-03) | source-verified |
| `advanceStoredCropQuality` | `engine/crop-quality.ts:465` | Night caller `agronomy.ts:1365` | source-verified |
| `binMixingSpoilageShare` | `engine/storage-logistics.ts` | grain-only (`drying.ts:240`); not misapplied to roots | source-verified |
| `harvestToInventory` | `engine/harvest.ts:418` | integer tonnes, safe-integer guard | source-verified |
| `settledLotPriceCents` | `engine/market-sale-paths.ts:108` | 5 outlet callers; no caller price | source-verified |
| `GRADE_DISCOUNTS` | `engine/market-sale-paths.ts:22` | US No.1/2/sample distinct | source-verified |
| `buildSettlementTicket` | `engine/elevator.ts:1036` | called `logistics.ts:561`; legacy `elevatorSettlementCents` dead (SB-08) | source-verified |
| `exportToolSchemas` | `tools/registry.ts:586` | schema cache from `providerVisibleTools():520` | source-verified |
| `runTick` | `engine/tick.ts#runTick` | canonical order + invariants | source-verified |
| `buildObservation` | `engine/observe.ts#buildObservation` | alerts/deadlines/opportunities | source-verified |
| `postLedgerEntry` | `engine/ledger.ts#postLedgerEntry` | balanced postings | source-verified |
| `scoreFarmRun` | `engine/scoring.ts#scoreFarmRun` | dual basis, NAV buckets | source-verified |
| `assertStateInvariants` | `engine/state/invariants.ts#assertStateInvariants` | tick + persisted read | source-verified |

## Dispatcher plumbing checks

| Check | Result |
|---|---|
| `TOOL_REGISTRY` duplicate/shadow registrations for sugar-beet tools | none found (SV) |
| `providerVisibleTools` hides placeholders | `registry.ts:520` filters `placeholder !== true` (SV) |
| `availableToolsForState` phase/domain predicate | `registry.ts:498-517`; `sell_spot` Evening-gated, reads phase `*` (SV) |
| `validateToolArgs` / required-alternative handling | `runner/tool-validation.ts:39` (SV) |
| `normalizeToolArgKeys` aliases | `tools/registry-types.ts:206,276` (SV) |
| `invokeTool` idempotency/rollback | `runner/dispatcher.ts:798-881`; `invokeBatch` snapshot rollback (SV) |
| Caller-controlled economics | `IGNORED_SALE_PRICE_ARGS`; `ignoredArgs` echo in `sell_spot` (SV) — no caller price mint found |
| Units / integers | `harvestToInventory` `Math.round` + safe integer; root `cwt`/`t`/`short_ton` units (SV) |
| ID uniqueness | `core/ids.ts#uniqueNoticeId`; canonical sequence IDs (SV) |
| Phase / horizon | day-130 final planting, Night-only stored decay, 365-day horizon (SV) |
| Tick persistence | `facade.ts#snapshot` identity cache; `assertStateInvariants` on read (SV) |

## Seven-gate roll-up

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Identity | ✓ | ✓ | ✓ | partial | **fail** | ✓ | ✓ |
| 2 Soil | ✓ | ✓ | ✓ | partial | ✓ | ✓ | ✓ |
| 3 Nutrition | ✓ | ✓ | ✓ | ✓ | partial | ✓ | ✓ |
| 4 Weather | ✓ | ✓ | ✓ | partial | partial | ✓ | ✓ |
| 5 Management | ✓ | ✓ | ✓ | **fail** | ✓ | ✓ | ✓ |
| 6 Planting | ✓ | ✓ | ✓ | partial | ✓ | ✓ | ✓ |
| 7 Growth | ✓ | ✓ | ✓ | ✓ | **fail** | ✓ | ✓ |
| 8 Harvest timing | ✓ | ✓ | ✓ | partial | **fail** | ✓ | ✓ |
| 9 Harvest/grade | ✓ | ✓ | ✓ | **fail** | ✓ | ✓ | ✓ |
| 10 Sale economics | ✓ | ✓ | ✓ | ✓ | partial | ✓ | ✓ |
| 11 Storage | ✓ | ✓ | ✓ | **fail** | ✓ | ✓ | ✓ |
| 12 Unsellable | ✓ | ✓ | ✓ | partial | partial | ✓ | ✓ |
| 13 Profit/invariants | ✓ | ✓ | ✓ | ✓ | partial | ✓ | not verifiable (econ) |

## Knowledge-graph validation

The project post-task `lat check` was invoked. It reported `Check failed` with no
detail; because this audit did not modify any `lat.md/` file or source symbol (hard
constraint), any validation failure is pre-existing and outside this audit's scope.
No attempt was made to repair `lat.md/` content.

## Bottom line

Technical support: **Partially functional**. The spine is wired and source-verified;
SB-01, SB-02 and SB-03 are the three load-bearing gaps. Economic viability:
**Not verifiable** (SB-10). Overall: **Partially functional**.
