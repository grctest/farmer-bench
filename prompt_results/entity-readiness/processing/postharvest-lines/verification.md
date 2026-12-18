# Verification record — postharvest lines

## Method and constraints honoured

- **Source-first static audit only.** No `bun test`, no full check chain, no CI check, no live model/provider API, no fixed-seed dispatcher probe (no explicit operator authorization), no subagents. Runtime behavior was **not re-probed**; no claim below is `[runtime-probed]`.
- Design docs read first (non-test Markdown directly under `lat.md/`, plus root `README.md`/`CHANGELOG.md`; `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/tool-plumbing.md` treated as the implementation map). `plans/`, `deferred/`, `core_plans/` were **not** used to establish current status (the `core_plans/10-...` PH-xx identifiers were consulted only to decode the prompt's historical finding IDs).
- Prior report files in this folder were read as **historical leads only** and superseded. No source, test, catalog, config or `lat.md/` file was modified.

## Persona / evidence frame (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `standard` |
| Opening scenario | default |
| Horizon | 365 days / 1,460 ticks |

No dispatcher call was made with this frame. Committed artifacts are dated evidence; they do not prove today's source behaves identically.

## Evidence labels used in the stage documents

- `[source-verified]` — derived from a current file/symbol read in this audit.
- `[committed-artifact]` — restates a `lat.md` design/catalog statement (dated).
- `[historical]` — prior-audit text, explicitly not used to establish status.
- `[runtime-probed]` — **none** in this report.

## Source files inspected (current tree)

- `src/farmbench/engine/postharvest.ts` — `POSTHARVEST_LINES` (`:46-102`), `postharvestProduceGrade` (`:107-126`), `PostharvestLineState`/`PostharvestState` (`:129-143`), `MAX_POSTHARVEST_LINES = 8` (`:177`), `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`:184`), `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` (`:191`), `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`:199`), `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` (`:207`), `lotQuantityKg`/`kgToLotUnit` (`:229-298`), `pruneProcessedDays` (`:305-332`), `buildPostharvestLine` (`:367-441`), `decommissionPostharvestLine` (`:464-497`), `processHarvestLot` (`:500-732`), `advancePostharvestNight` (`:739-794`), `disposeExpiredGradedLot` (`:798-871`).
- `src/farmbench/engine/value-added-processing.ts` — `finishedGoodPriceCentsPerKg` (`:206-214`), `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:294`), `GRADED_LOT_ID_SUFFIX`/`isGradedLotId` (`:406-411`), `gradedLotExpiryDay`/`gradedLotExpired` (`:428-453`), `gradedLotPriceCentsPerKg` (`:462-468`), `gradedLotSaleGate` (`:481-512`), `gradedLotSettlementBlock` (`:527-545`), `finishedGoodSaleGate` (`:625-666`), `processValueAddedBatch` graded intake (`:887-908`), `decommissionProcessingLine` (`:836`).
- Sale outlets — `tools/registry/market-channels.ts` (`sell_direct` graded gate `:851-870`, price `:1204-1244`, ignored args `:924-932`, readout `:1347-1349`); `tools/registry/markets.ts` (`sell_product` `:912-961`, `sellFinishedGoodLot` `:169-262`, graded gate `:186,212,1019`); `engine/markets.ts#sellSpotLot` graded block `:994`; `engine/market-system.ts` Night fill `:1539`; `tools/registry/logistics.ts` elevator ticket `:1536`; `engine/community.ts:415`; `engine/market-sale-paths.ts#settledLotPriceCents` `:476-708`.
- Tools / registry — `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (postharvest tools orders 141-143, `:71-199`); `tools/registry/value-added-processing.ts#dispose_expired_finished_good` (`:306-325`); `tools/registry/structures.ts#structureInUse` (`:73-92`); `tools/registry.ts#availableToolsForState` (`:1054-1088`); `tools/input-schema-fallbacks.json`/`.ts` (postharvest arg keys, `COMMON_TOOL_ARG_KEYS` `:1199`, `REJECTED_PRICE_ARG_KEYS` `:752`); `providers/prompt.ts#EXPANSION_TOOL_NAMES` (`:236-252`).
- Engine plumbing — `engine/crop-quality.ts#publishedTestWeightBandForCrop` (`:2669-2685`), `#harvestGradeForCrop` (`:2738-2752`); `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` (`:2226`), `#valueAddedAlerts` (`:2229-2249`), `#postharvestAlerts` (`:2458-2503`); `engine/observe-views.ts#postharvestView` (`:5842-5898`, alert wiring `:5075`); `engine/observe.ts#buildObservation` (`:4013`, `:4676`); `engine/labor-system.ts#runNightDomainPasses` (`:520-535`); `engine/scoring.ts#collectRawSums` (`:765-819`), `#structureNavBasisCents` (`:431-437`), `#computeNav` (`:1032`); `engine/tick.ts#runTick` (`:83`, invariant call `:117`); `engine/state/invariants-extra.ts` postharvest bounds (`:149-169`).
- Boundary — `tools/tool-codes.ts` (`isKnownToolCode` `:989`, `TOOL_RESULT_CODES` `:706`, `DOMAIN_REJECTION_CODES` `:718`); `runner/dispatcher.ts:1575-1588` (unregistered-code → `HARNESS_ERROR`).

## What the audit did and did not establish

- **Established `[source-verified]`:** line identity/constants, build and NAV posting, guard ordering, real lot intake with trim/grade/premium and collision-checked minting, Night spoilage write-down, gate coverage across outlets, observation/alerts, ledger/NAV inclusion, tick invariant bounds.
- **Established as defects `[source-verified]`:** PH-A1 unregistered guard codes, PH-A2 phantom decommission tool, PH-A3 pre-sale premium income, PH-A4 dead line-condition state, PH-A5 helper/authority drift, PH-A6 one-day alert gap, PH-A7 unreachable line cap.
- **Not established:** any runtime success — no 365-day run, no dispatcher invocation, no settlement measurement, no second-season replay. Technical support is therefore reported separately from economics; neither generic reference profitability nor one seed would establish entity profitability.

## Limits / caveats

- Static analysis cannot prove a dispatcher path succeeds; all "reachable/executed" judgements are structural (registry + handler + caller wiring), not behavioural.
- The value added at processing (`premiumCents`) and the shelf-life write-down were read as arithmetic from source, not executed.
- `lat.md` statements are dated committed artifacts; where they conflict with current source (notably the prompt's PH-01 caveat), current source governs.
