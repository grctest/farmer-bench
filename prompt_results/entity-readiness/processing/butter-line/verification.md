# Verification record: butter processing line

## Method and frame

- Source-first static audit of the current tree; work derived from source/docs before consulting the prior report.
- Persona recorded: seed **`3`**, **`standard` ruleset**, **`standard` canonical opening** (`CANONICAL_OPENING_ID`), horizon **365 days / 1,460 ticks**. Used only as the frame for source arithmetic; no dispatcher run executed.
- **No tests or test commands were run** (`bun test`, harnesses, CI checks all excluded by operator instruction). No live model provider / LLM API used. No source, test, catalog, config or `lat.md/` file was modified.
- **No fixed-seed dispatcher probe was run** (not authorized). Runtime behavior is **not re-probed**. Dispatcher-success claims are therefore absent.
- No `runtime-probed` claim is made. The committed `docs/reference/scripted-year-baseline.json` is dated evidence only and is not used to establish current butter behavior.

## Claim labels

| Label | Use in this report |
|---|---|
| **source-verified** | All stage matrices, traces, guard codes, arithmetic and current findings, derived from current files |
| **historical** | The prior `findings-and-fixes.md`/`README.md`/`stages.md` and the `docs/issue-registry.json` F-BUTTER-* leads; finding IDs F-01–F-05 preserved from them |
| **committed-artifact** | Not relied on for any current conclusion |
| **runtime-probed** | None |

## Source files and symbols inspected

- `src/farmbench/engine/value-added-processing.ts` — `PROCESSING_LINES` (`:56-196`, butter `:70-82`), `finishedGoodPriceCentsPerKg` (`:206-214`), `MAX_PROCESSING_LINES` (`:288`), `MAX_PROCESSING_BATCHES` (`:291`), `SHELF_LIFE_SPOILAGE_SHARE` (`:294`), `cropYearDeadline` (`:331-340`), `recordNightNotice` (`:348-389`), `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:398`), `gradedLotSaleGate`/`gradedLotSettlementBlock` (`:481-545`), `isProcessingLineId` (`:548`), `ProcessingLineState`/`ProcessingBatchState`/`ValueAddedState` (`:553-678`), `finishedGoodSaleGate` (`:625-666`), `buildProcessingLine` (`:739-813`), `decommissionProcessingLine` (`:836-883`), `processValueAddedBatch` (`:887-1190`), `advanceProcessingNight` (`:1196-1305`), `disposeExpiredFinishedGood` (`:1308-1382`).
- `src/farmbench/tools/registry/value-added-processing.ts` — four single entries (`:85-326`); `get_value_added_status` profiles/status (`:180-304`).
- `src/farmbench/tools/registry/market-channels.ts` — `sell_direct` (`:463+`), finished-good gate (`:876-894`), lot/lien resolution (`:592-825`), register settlement (`:1149-1244`).
- `src/farmbench/tools/registry/markets.ts` — `FINISHED_GOOD_PRICE_ARGS` (`:139-147`), `sellFinishedGoodLot` (`:154-288`), `sell_product` (`:909-961`).
- `src/farmbench/engine/market-sale-paths.ts` — `settledLotPriceCents` (`:476-718`), `bookValueIsCostBasisOnly` (`:556-559`, `:694-695`).
- `src/farmbench/engine/markets.ts` — `sellSpotLot` (`:932-1136`).
- `src/farmbench/engine/postharvest.ts` — `POSTHARVEST_LINES` (`:46-102`), `postharvestProduceGrade` (`:107-126`), `POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:184`), `processHarvestLot` (`:500-...`), `decommissionPostharvestLine` (`:464`).
- `src/farmbench/engine/crop-quality.ts` — `publishedTestWeightBandForCrop` (`:2669`), `harvestGradeForCrop` (`:2738`).
- `src/farmbench/engine/observe-alerts.ts` — `VALUE_ADDED_PENDING_EXPIRY_DAYS` (`:2226`), `valueAddedAlerts` (`:2229-2301`), `valueAddedObservation` (`:2303-2400+`).
- `src/farmbench/engine/labor-system.ts` — `runNightDomainPasses` (`:520-...`) calls `advanceProcessingNight` (`:533`) and `advancePostharvestNight` (`:535`) on both hired and owner-only farms (`:628`, `:1174`).
- `src/farmbench/engine/tick.ts` — `runTick`, `CANONICAL_SYSTEM_ORDER`, invariant cadence (`:26-43`, `:83-119`).
- `src/farmbench/engine/state/invariants.ts` / `invariants-extra.ts` — `assertValueAddedState` (`:958-1009`) and hub inclusion (`:100`, `:158`).
- `src/farmbench/engine/scoring.ts` — `collectRawSums` (`:765-809`), inventory/structures in NAV (`:771-796`), forced haircuts (`:1055-1057`).
- `src/farmbench/engine/food-safety.ts` — `RESIDUE_TESTED_PRODUCTS`/`residueTestRequired` (`:17`, `:47-49`), `FinishedGoodSaleBlock` (`:458-461`), `lotConsumptionBlock` (`:892-940`).
- `src/farmbench/tools/tool-codes.ts`, `src/farmbench/runner/dispatcher.ts:1575-1588`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry.ts#availableToolsForState:1053-1088`, `src/farmbench/tools/registry/structures.ts#structureInUse:55-99`.
- `src/farmbench/engine/scenario.ts:82`, `:223-237`; `src/farmbench/catalog/data/products/livestock.json:67-81`; `catalog/data/markets/markets.json:76-99`; `catalog/data/equipment.json:945`, `:1001+`.
- Design docs: `lat.md/crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `machinery-labor.md`, `finance-night.md`, `scoring.md`, `tool-domains.md`, `tool-plumbing.md`, `tool-catalog.md` (grep), `invariants.md`, `community-welfare.md`, `compliance-trade.md`, plus root `README.md` and `CHANGELOG.md`.

## Cross-checks performed

- Exactly one registration of each of `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good` (repo-wide grep).
- Caller search for `advanceProcessingNight`, `finishedGoodSaleGate`, `postharvestProduceGrade`, `harvestGradeForCrop`, `lotConsumptionBlock`, `decommission_processing_line`.
- Result-code registration check for all codes emitted by the butter path; `NO_PROVENANCE` and the hinted `RESIDUE_HOLD_ACTIVE` are absent from `tools/tool-codes.ts`.
- Arithmetic reconciled from published constants (see stage 9); no runtime assertion.

## Limits

- No 365-day run proves terminal state, a second-season cycle or absence of harness faults.
- Dispatcher validation/normalization/idempotency routing was inspected statically only; no call was dispatched.
- Economic non-viability (F-06) is a proof from constants, not a measured NAV result; any change to the provisional register or labour/energy bands invalidates the arithmetic and must be re-derived.
- Buyer standing, certification premiums and channel labour can move realized price at `sell_direct`, but the maximum published premium still leaves the register below book cost; a seed-specific counterfactual was not run.
