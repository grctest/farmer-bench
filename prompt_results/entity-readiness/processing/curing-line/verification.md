# Verification record — curing processing line

## Method and frame

- Source-first static audit of the **current** codebase, working from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/NAV → invariants.
- Evidence frame recorded, **not executed**: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (4 phases/day). The operator did not authorize a fixed-seed public-dispatcher probe, so **runtime behavior was not re-probed**. No `bun test`, full check chain, CI check or live model provider was used. No source, test, catalog, config or `lat.md/` file was modified.
- Evidence labels: **source-verified** for all current-code claims; **committed-artifact** for dated design-doc statements; **historical** for prior-audit text; **runtime-probed** for none. Committed artifacts are dated evidence, not proof of today's runtime behavior.

## Design-doc intent consulted (committed-artifact)

- `README.md`, `CHANGELOG.md` (dated context only).
- `lat.md/crop-operations.md#Value-added processing` and `#Specialty post-harvest and protected cultivation` — profile table, capital/batch lifecycle, register pricing, Night notices, produce-line `redirect` scope.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md` — direct/settlement channels.
- `lat.md/machinery-labor.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — capital, Night, NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/invariants.md`, `lat.md/state-seams.md`, `lat.md/community-welfare.md`, `lat.md/crops.md`, `lat.md/flowers.md`, `lat.md/web-client.md` — tool surface, schema fallbacks, seam seams and cross-domain gates.
- A full-corpus term survey of every non-test Markdown file directly under `lat.md/` was used to locate the focused sections above; `lat.md/tests/**` and `lat.md/.cache/**` were excluded. `plans/` and `deferred/` were not used to establish status.

## Source inventory (source-verified)

| File | Symbols / lines checked |
|---|---|
| `src/farmbench/engine/value-added-processing.ts` | `PROCESSING_LINES` (`:56-196`, `curing` `:129-152`), `finishedGoodPriceCentsPerKg` (`:206-214`), `rawInputProductId`/`MEAT_INPUT_IDS` (`:233-255`), `rawLotQuantityKg` (`:263-285`), `MAX_PROCESSING_LINES` (`:288`), `MAX_PROCESSING_BATCHES` (`:291`), `SHELF_LIFE_SPOILAGE_SHARE` (`:294`), `recordNightNotice` (`:348-389`), `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:398`), graded-lot gates (`:409-545`), `finishedGoodSaleGate` (`:625-666`), `ValueAddedState` (`:669-678`), `buildProcessingLine` (`:739-813`), `decommissionProcessingLine` (`:836-883`, no caller), `processValueAddedBatch` (`:887-1190`), `advanceProcessingNight` (`:1196-1305`), `disposeExpiredFinishedGood` (`:1308-1382`) |
| `src/farmbench/tools/registry/value-added-processing.ts` | `valueAddedToolEntries` — `build_processing_line` (`:85-107`), `process_value_added_batch` (`:108-176`), `get_value_added_status` (`:177-305`), `dispose_expired_finished_good` (`:306-325`) |
| `src/farmbench/tools/registry/market-channels.ts` | `sell_direct` (`:463-472`), finished-price authority (`:515`, `:544`), lot resolution (`:580-683`), lien by resolved lot (`:815-824`), graded/finished gates (`:848-894`), ignored price args (`:922-932`), settlement (`:1149-1278`) |
| `src/farmbench/tools/registry/markets.ts` | `FINISHED_GOOD_PRICE_ARGS` (`:139-147`), `sellFinishedGoodLot` (`:149-274`), `sell_product` (`:909-961`) |
| `src/farmbench/engine/market-sale-paths.ts` | `lotQualityPricingInputs` (`:185-232`), `SettledLotPricingInput.bookValueIsCostBasisOnly` (`:418`), `settledLotPriceCents` (`:476-718`) |
| `src/farmbench/engine/postharvest.ts` | `POSTHARVEST_LINES` (`:46-102`), `postharvestProduceGrade` (`:107-126`), `POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:184`), `processHarvestLot` (`:500-674`) |
| `src/farmbench/engine/crop-quality.ts` | `publishedTestWeightBandForCrop` (`:2669`), `harvestGradeForCrop` (`:2738-2752`) |
| `src/farmbench/engine/community.ts` | `neighbourSaleBlock` (`:372-440`) — finished-good gate at `:425-439` |
| `src/farmbench/tools/registry/markets-specialty.ts` | finished-good gate at `:962-978` |
| `src/farmbench/tools/registry/structures.ts` | `structureInUse` (`:51-172`, hints `:73-91`), `sell_structure` (`:187-228`) |
| `src/farmbench/tools/registry.ts` | `isAgentAdmitted` (`:962`), `providerVisibleTools` (`:968-970`), `toolsForPhase` (`:1037-1039`), `availableToolsForState` (`:1054-1088`), `exportToolSchemas` (`:1157-1218`) |
| `src/farmbench/tools/input-schema-fallbacks.ts` | recorded keys (`:240-241`), `AUDITED_TOOL_ARG_KEYS` (`:363`), `handlerArgSurfaceFor` (`:680-698`), `REJECTED_PRICE_ARG_KEYS` (`:752-762`), `COMMON_TOOL_ARG_KEYS` (`:1199-1278`) |
| `src/farmbench/runner/tool-validation.ts` | `ECHOED_SOURCE_ARG_KEYS` (`:112-116`), `unsupportedToolArgs` (`:134-160`), `validateToolArgs` (`:252+`) |
| `src/farmbench/runner/dispatcher.ts` | `idempotencyKey` (`:922-940`), `invokeTool` (`:944-966`), `invokeToolDispatch` (`:997-1063`) |
| `src/farmbench/engine/labor-system.ts` | `runNightDomainPasses` (`:519-549`) — `advanceProcessingNight` at `:533` |
| `src/farmbench/engine/tick.ts` | `runTick` (`:83-120`) — summary tier `:109`, full invariants `:116-118` |
| `src/farmbench/engine/state/invariants.ts` / `invariants-extra.ts` | `assertStateInvariants` → `assertValueAddedState` (`:100`, `:158`); `assertValueAddedState` (`:958-1009`) |
| `src/farmbench/engine/observe.ts` / `observe-views.ts` / `observe-alerts.ts` | `valueAddedObservation` wiring (`:4664-4668`, `:372`, `:5074`), `VALUE_ADDED_PENDING_EXPIRY_DAYS` and `valueAddedAlerts` (`:2226-2301`), `valueAddedObservation` (`:2304-2442`) |
| `src/farmbench/engine/scoring.ts` | `collectRawSums` — inventory `:771-775`, structures `:790-796`; `computeNav` `:1032+` |

## Claims that could not be established

- **No runtime success claim:** dispatcher reachability, idempotency replay behavior, phase-gated availability at a live session, and 365-day terminal state were not exercised. All such statements in the stage docs are marked source-verified (static) or explicitly "not verifiable".
- **Economics:** the 6,800,000¢ capital, 98,100¢/day transformation cost and 194,400¢/day register gross are source-derived arithmetic only. Raw input book value, channel premium/standing/delivery penalties, 90-day spoilage and limited 90 kg/day capacity make entity profitability unproved; neither generic reference profitability nor the adopted seed establishes it.
- **Second-season repetition:** state is immutable and persisted in `FarmState`, and multiple batches per day are structurally supported, but a second *season* lies outside the single 365-day horizon and was not run.

## Cross-checks performed

- Duplicate-registration check: `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good`, `sell_direct`, `sell_product` each have exactly one registry entry; no placeholder registration or shadow entry was found.
- Schema parity check: handler keys (`kind`/`lineKind`, `lineId`/`line_id`, `lotId`/`lot_id`, `packaged`, `product`, `quantity`, `channel`) are admitted by the generated fallback schemas (`COMMON_TOOL_ARG_KEYS` + per-tool recorded keys); caller price keys are classified as echoed (`ECHOED_SOURCE_ARG_KEYS`) and never authoritative.
- Caller search for every named helper: `advanceProcessingNight` (one live caller), `decommissionProcessingLine` (**zero** live callers — F-02), `finishedGoodSaleGate` (live at four outlets), `finishedGoodPriceCentsPerKg` (live at both sale outlets plus status), `postharvestProduceGrade`/`harvestGradeForCrop` (live).
