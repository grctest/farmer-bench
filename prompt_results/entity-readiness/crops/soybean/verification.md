# Verification — `soybean` audit

## Scope and inputs

- Prompt executed: `plan-prompt/crops-03-soybean.md` (single standalone audit, no network).
- Design docs read: all named non-test `lat.md/*.md` (crops, crop-operations, catalog, catalog-domains, land-water, weather, nutrient-herd-detail, scheduler, machinery-labor, marketing-channels, events-markets, finance, finance-night, tool-catalog, tool-domains, tool-plumbing, tools, navigation, agent-readiness, remediation-state, code-quality-improvements, simulation, state-model, invariants, scoring) plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/` and `deferred/` not used for status.
- Current map treated as authoritative: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`.
- Method: source-first. Findings were formed from current `src/` before consulting prior audits; prior audits only preserved IDs/probe suggestions and were re-verified in source.
- Persona: seed **3**, `standard` ruleset, canonical opening, **365-day / 1-year** horizon; a 2-year path was examined analytically for rotation memory only.

## Explicit non-claims

- **No dispatcher probe was run** (operator authorization not given). No `bun test`, no full check chain, no live provider. Runtime behavior is **not re-probed**; no runtime success is claimed in any stage.
- Published reference profitability (seed 3 profitable; seeds 1–2 unprofitable) is a **committed-artifact/historical** fact from `README.md`/`CHANGELOG.md`, not evidence that *this* soybean path is profitable.
- Source arithmetic was used only where it proves a defect or a boundary (e.g. soybean excluded from the cover-termination N-credit branch; season feasible before Nov 15), never to assert a successful run.

## Evidence labels used

| Label | Meaning | Used for |
|---|---|---|
| source-verified | Read directly from current `src/` this session | all engine/tool traces |
| committed-artifact | Dated catalog/JSON value, not re-executed | `soybean.json`, `grain-handling.json`, RMA/calibration tables |
| historical | Prior audit/changelog statement, not status proof | remediation history, published profit figures |
| not re-probed | Would need an authorized dispatcher run | all runtime success/economics claims |

## Gate coverage

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | one registry entry per tool; `TOOL_REGISTRY` uniqueness throw (`tools/registry.ts:432-441`); `providerVisibleTools` (`:519-522`); closed schemas via `exportToolSchemas` (`:586-645`). No duplicate soybean tool found. |
| Reachable | PASS | `availableToolsForState` phase/domain/prereq (`registry.ts:498-517`); work orders bind or queue with enabling tool (`tool-domains.md:29`); capacity from state (`scheduler/capacity.ts`). |
| Executed | PASS | `invokeTool` validation + normalization + idempotency (`runner/dispatcher.ts:1154-1179,1384-1389`); handlers in domain entry arrays; scheduler/Night passes live (`tick.ts#runTick`, `market-system.ts:233`). |
| Effective | PARTIAL | yield/quality/moisture/grade/price variables all move from persisted state; **SB-01** (N credit) and **SB-02** (window) are the material exceptions. |
| Observable + recoverable | PARTIAL | alerts/deadlines/enabling tools exist (`tools.md:21-24`); **SB-03/SB-04** are observability gaps. |
| Settled + durable | PASS | `postLedgerEntry` double-entry, `settledLotPriceCents` caps payable at graded quote, invariants on every tick/snapshot (`invariants.ts:11`), year-boundary history merge. |
| Repeatable + economical | PARTIAL / NOT VERIFIABLE | guard paths and 2-year rotation quality are source-verified; **no fixed-seed run was authorized**, so economic viability is not verifiable. |

## Source chain verified

`TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools`/`exportToolSchemas` (`:519,586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeTool` (`runner/dispatcher.ts:798`) → handler (`tools/registry/*`, `registry-work-order-*`) → engine mutation (`engine/crop-completion.ts`, `agronomy.ts`, `market-system.ts`) → scheduler/Night (`engine/scheduler/index.ts`, `engine/market-system.ts`, `engine/labor-system.ts#runNightDomainPasses`) → observation (`engine/observe.ts#buildObservation`, `tools/registry/observability.ts`) → ledger/scoring (`engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`) → invariants (`engine/state/invariants.ts#assertStateInvariants`).

## Specific symbol checks

- `loadCropCatalog`/`findCropDefinition` resolve `soybean`; `CROP_IDS` includes it; `seedPopulationForCrop` = 140,000 planted / 122,500 final stand; `varietiesForCrop` = 2 SKUs; `SPECIALTY_PROGRAMME_TERMS` has distinct `ip_soybean` (50¢) and `high_oleic_soybean` (75¢) with approved SKU `seed-soybean`. ✓
- 1,200-GDD target and day-166 final planting live; 0.5 bu/ac shatter, 60 lb/bu, 18% severe gate, 3¢/pt shrink bound the lot. ✓
- Ky 0.85/0.5/1.1, EMC drydown, combine settings, Night storage rot, settled pricing across outlets, invariants — all have live callers. ✓
- 40 lb/ac legume N credit and `legumeNCreditForCrop` — **no live caller for soybean** (SB-01).
- `CONTRACT_FALLBACK_FACTOR = 0.8` not reachable for soybean (SB-05).

## Deliverables produced

`README.md`, `stage-01-identity-catalog.md` … `stage-13-profit-repeatability.md` (13 stage docs), `findings-and-fixes.md`, `verification.md`. No source, test, catalog, config or `lat.md/` file was modified.
