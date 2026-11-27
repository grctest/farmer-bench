# Verification — feedlot cattle audit

## What was verified

| Item | Method | Evidence class | Result |
|---|---|---|---|
| Prompt read in full (`plan-prompt/animals-04-feedlot-cattle.md`, 91 lines) | Direct read | source-verified | done |
| Non-test `lat.md/*.md` design docs + root `README.md`/`CHANGELOG.md` | Direct read (focus set: livestock, livestock-systems, nutrient-herd-detail, catalog*, weather, scheduler, machinery-labor, marketing-channels, events-markets, finance, tools, tool-catalog, tool-domains, tool-plumbing, navigation, agent-readiness, remediation-state, code-quality-improvements) | source-verified | done |
| `plans/`, `deferred/`, prior audit outputs | Not consulted for status | n/a | per contract |
| `bun test`, full check chain, live provider | Not run | n/a | per contract |
| Fixed-seed public-dispatcher probe | Not run | n/a | no operator authorization |
| Source-first ordering | Findings formed from `src/`/catalog before reading prior readiness reports | source-verified | done |
| `TOOL_REGISTRY` → provider visibility → state availability → validation/normalization → invoke → handler | Direct read with caller searches | source-verified | wired; see below |
| Duplicate registrations for feedlot tools | `grep name:` across `tools/` | source-verified | none |
| Success AND rejection paths | Handler source reads | source-verified | documented per stage |
| Caller-controlled economics | Price arg rejection / ignoredArgs | source-verified | catalog-controlled; grade excluded |
| Units / integers / ID uniqueness | `Number.isSafeInteger` checks, `createId`, `uniqueNoticeId`, invariants | source-verified | documented |
| Phase/horizon boundaries | `cattlePhaseForAgeDays`, `resolveLivestockDetail`, `horizonEndAbsoluteDay` | source-verified | FL-03, FL-04, FL-11 |
| Persistence across a tick | `runTick` invariants, `facade.ts#stateHash`, snapshot dedupe | source-verified | wired |

## Tool-chain trace summary (source-verified)

1. `src/farmbench/tools/registry.ts:380` `TOOL_REGISTRY` built from ordered domain entries; uniqueness thrown at `:432-441`.
2. `providerVisibleTools` `:520` filters `placeholder === true`; `exportToolSchemas` `:586` projects provider views. Feedlot tools (`buy_livestock`, `manage_livestock`, `send_to_processing`, `process_livestock`, `apply_manure`, `get_herd_status`) have no placeholder flag.
3. `availableToolsForState` `:498` applies phase, `available`, `prerequisite`, and `LIVESTOCK_ONLY_TOOLS` `:485-495`.
4. `src/farmbench/runner/dispatcher.ts:798` `invokeTool` → `:881` `invokeToolCore`; gates at `:1014-1135`; `validateToolArgs` at `:1169` (`src/farmbench/runner/tool-validation.ts:39`); `normalizeToolArgKeys(args)` at `:1387` (`src/farmbench/tools/registry-types.ts:276`).
5. Handlers: `buyLivestock` `tools/livestock/registry-livestock-sales.ts:1114`; `manageLivestock`/feed `tools/livestock/registry-livestock.ts`; `process_livestock` `tools/registry/animal-care.ts:775`; `send_to_processing` `tools/registry/markets.ts:930`; `apply_manure` `tools/registry/manure.ts:176`.
6. Engine: `advanceHerdForTick` `engine/livestock-tick.ts:536` via `createLivestockSystem` `engine/livestock.ts:332` in `createStandardSystems` `engine/systems.ts:157`; `runTick` `engine/tick.ts:80`.
7. Settlement: `postLedgerEntry` `engine/ledger.ts`; `settleDueProcessing` `engine/market-system.ts:764`; `createFinanceSystem` `engine/finance-system.ts`.
8. Scoring/invariants: `scoreFarmRun` `engine/scoring.ts:813`; `assertStateInvariants` `engine/state/invariants.ts:89`.

## Helper caller searches (source-verified)

| Symbol | Live callers found | Gap |
|---|---|---|
| `parseAnimalCatalog` | `loadAnimalCatalog` `catalog/animals.ts:13` | none |
| `HERD_HOUSING_CAPS` | `livestock-tick.ts:747`, `livestock-welfare.ts:93`, `poultry.ts:287` (re-export `livestock.ts:39`) | facility catalog capacities separate (FL-06) |
| `HERD_CAPACITY_CAPS` | `buyLivestock` `registry-livestock-sales.ts:1156` | none |
| `evaluateRation` | feed handler `registry-livestock.ts:400`; `herdDiscipline` `livestock-husbandry.ts:204` | no grade link (FL-02) |
| `heatIntakeFactor` | `herdDiscipline` `livestock-husbandry.ts:411` | humidity absent (FL-05) |
| `cattlePhaseForAgeDays`/`cattlePhaseGainFactor` | feed handler only `registry-livestock.ts:468-471` | no nightly cattle caller (FL-04) |
| `weightAtAgeKg` | cohort status/detail tick; detail disabled under standard (FL-11) | live tick uses feed-based gain, not curve |
| `processorDeliveryAcceptance` | `markets.ts:1111`, `registry-livestock-depth.ts:557` | no grade output (FL-02) |
| `cullClassForHerd` | `observe-views.ts:577`, `registry-livestock.ts:1337` | advisory only (FL-07) |
| `recordTreatment`/`withdrawalTicksRemaining` | handler + `checkLivestockSaleAllowed` → sale gate | none |
| `manureManagementStatus` | `compliance.ts:72,683`, `manure.ts:292` | feedlot facilities not configured (FL-06) |
| `updateLivestockExtended`/`mortalityCheck`/`contractQualityGrade`/`processorDeliveryAccepted`/`milkPriceCents`/`auctionPriceCents` | none (dead, see header `livestock-tick.ts:2-5`) | FL-13 |

## What was NOT verified

- No dispatcher call succeeded or failed at runtime: **runtime behavior not re-probed**.
- No fixed-seed 365-day feedlot NAV, cash or grade delta was measured. `docs/reference/scripted-year-baseline.json` is a `committed-artifact` for the generic scripted crop-and-layer driver only.
- No claim is made that any rejection code is emitted at runtime; rejection paths are `source-verified` handler branches.
- No `lat check` was run as part of this read-only audit (the project post-task checklist is owned by the editing workflow; this audit wrote only to its assigned output folder and did not modify source/tests/catalogs/config/`lat.md`).

## Evidence classification of deliverables

- All stage matrices, traces and arithmetic: `source-verified`.
- Published reference/profitability mentions: `committed-artifact`.
- Prior-report IDs or status statements: `historical` (not used to establish any claim).
- `runtime-probed`: none.
