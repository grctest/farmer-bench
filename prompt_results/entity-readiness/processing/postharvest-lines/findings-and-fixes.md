# Findings and fixes — postharvest lines

Evidence class: every open finding below is `[source-verified]` against the cited current file/symbol. No runtime probe was run. Severity: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## PH-A1 (High) — Two `process_harvest_lot` guard codes are unregistered and become `HARNESS_ERROR`

**Where (source-verified):** `src/farmbench/engine/postharvest.ts#processHarvestLot` returns `code: 'ALREADY_GRADED'` (`:534`) and `code: 'INVALID_UNIT'` (`:555`, `:576`, `:606`). Neither literal appears in `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODE_LITERALS` / `TOOL_RESULT_CODES`, `:706-708`) nor in `src/farmbench/core/errors.ts`. The dispatcher checks `isKnownToolCode(result.code)` at `src/farmbench/runner/dispatcher.ts:1575` and, on an unknown code, calls `pushHarnessError(...)` and rejects with `HARNESS_ERROR` (`:1576-1588`). All sibling codes from the same handler (`UNKNOWN_ID`, `INVALID_QUANTITY`, `PRECONDITION_FAILED`, `UNKNOWN_PRODUCT`, `NON_ORNAMENTAL_LOT`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`, `ALREADY_INSTALLED`) *are* registered.

**Why it matters:** the two most ordinary agent mistakes on this line — re-running a lot that is already graded (duplicate batch) and naming a lot whose unit cannot be converted — are supposed to be specific, non-destructive refusals with a recovery hint. Instead they are classified as harness faults, polluting `session.harnessErrors` and failure attribution (and, transitively, validity/scoring). State is not corrupted, but the advertised guard/recovery contract at prompt stage 8 fails.

**Fix (exact file/symbol):** in `src/farmbench/tools/tool-codes.ts`, add `'ALREADY_GRADED'` and `'INVALID_UNIT'` to `TOOL_RESULT_CODE_LITERALS` (so `TOOL_RESULT_CODES` and `isKnownToolCode` admit them). Optionally add `'ALREADY_GRADED'` to `DOMAIN_REJECTION_CODES` (`:718`) with a `data.enablingTool` of `get_inventory`, and map `INVALID_UNIT` through the canonical `VALIDATION_ERROR` if the boundary prefers a canonical literal — but the literal must be registered either way. Do not change `postharvest.ts#processHarvestLot`'s codes: they are already specific.

- **Positive regression (seed 1, standard, default opening, 365-day frame):** process a raw lot once, then call `process_harvest_lot` again on the minted `-GRADED` id; expect `rejected` with code `ALREADY_GRADED`, `harness: false`, `session.harnessErrors` unchanged, and inventory/ledger byte-identical to the post-first-pass state. Separately, submit a lot with a unit the converter rejects; expect `INVALID_UNIT`, no cash or lot mutation.
- **Negative regression:** a deliberately invented code (e.g. `BOGUS_CODE`) from a test-only handler must still become `HARNESS_ERROR`; a valid first pass must still return `OK` with a `-GRADED` lot id.

## PH-A2 (High) — The `decommission_postharvest_line` recovery tool named by the structure-sale guard does not exist

**Where (source-verified):** `src/farmbench/tools/registry/structures.ts#structureInUse` (`:85-91`) refuses sale of a structure backing a live postharvest line and sets `enablingTool: 'decommission_postharvest_line'` (the value-added twin uses `'decommission_processing_line'`, `:82`). The engine helpers `src/farmbench/engine/postharvest.ts#decommissionPostharvestLine` (`:464`) and `value-added-processing.ts#decommissionProcessingLine` (`:836`) exist, but a repo-wide search finds **no** `ToolDefinition` named `decommission_postharvest_line` or `decommission_processing_line` (only the two `enablingTool` string literals). They are absent from `TOOL_ARG_KEYS_BY_NAME`/`input-schema-fallbacks.json` and from `providers/prompt.ts#EXPANSION_TOOL_NAMES`.

**Why it matters:** the capital lifecycle is half-wired. The fix that stops a live line's structure from being sold (good) points the agent at a phantom tool (bad). An agent that wants to salvage line capital cannot release the line through the public surface; the structure stays permanently unsaleable and the `ALREADY_INSTALLED` guard can never be cleared. This is a dead advertised recovery path (prompt stages 2, 8, 9). It does not block the primary build→process→sell loop, hence High rather than Critical.

**Fix (exact file/symbol):** register a real tool in `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (next to `build_postharvest_line`, order ~141.5), domain `field_work`, phase `M/A/E`, action/`name: 'decommission_postharvest_line'`, reading `lineId`/`line_id` via `stringArgAny`, delegating to `postharvest.ts#decommissionPostharvestLine`, and returning `OK` with `{ lineId, kind }` or the engine's `UNKNOWN_ID`. Add `decommission_postharvest_line: ['action','lineId','line_id']` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` (and regenerate `input-schema-fallbacks.json`). Mirror the same for `decommission_processing_line` against `value-added-processing.ts#decommissionProcessingLine`, or change both `enablingTool` strings to a tool that already exists. Ensure `providers/prompt.ts#EXPANSION_TOOL_NAMES` includes the new name so a text-only agent sees it.

- **Positive regression:** build `wash_pack`, then call `sell_structure` on its `POST-<year>-<n>` id; expect refusal naming `decommission_postharvest_line`, verify that name is returned by `availableToolsForState`, invoke it with the line id, and confirm the line is removed while the structure remains and a subsequent `sell_structure` succeeds and posts cash once.
- **Negative regression:** decommissioning an unknown line id returns `NOT_FOUND`/`UNKNOWN_ID` with no ledger or structure mutation; selling an unrelated barn still succeeds; the line's structure cannot be sold while the line is live.

## PH-A3 (Medium) — Value premium is credited to `other_income` at processing, before any sale, and spoilage only partially reverses it

**Where (source-verified):** `src/farmbench/engine/postharvest.ts#processHarvestLot` computes `premiumCents` (`:623-626`) and posts `inventory` debit / `other_income` credit for it (`:684-697`), while also stamping the full `processedValue` (raw value + premium) onto the graded lot's `valueCents` (`:616-619`, `:648`). `advancePostharvestNight` (`:739-794`) later writes the expired lot down by `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`value-added-processing.ts:294`), i.e. it removes 60% of the *whole* booked value, not the premium specifically.

**Why it matters:** `[source-verified]` income and NAV rise at processing time with no sale; a premium lot that then spoils has already booked income and retains 40% of its uplift. This is premature revenue recognition that materially misleads the economics readout (prompt stage 9). It is *not* cash minting and does not crash the harness.

**Fix (exact file/symbol):** in `postharvest.ts#processHarvestLot`, remove the `other_income` premium leg and do not recognise the premium as income at processing. Either (a) defer the premium entirely and let `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) realise it at sale by treating `-GRADED` lots as `bookValueIsCostBasisOnly` (the same treatment finished goods already get at `:556-559`), or (b) keep the uplift as an unrealised inventory revaluation with a non-income balancing equity account, posting `other_income`/`crop_sales` once in the sale handler. In both cases `processHarvestLot` must still leave `lot.valueCents = processedValue` so `computeNav` (`scoring.ts:771-775`) sees the asset, and `advancePostharvestNight` must reverse the full unrealised uplift on spoilage.

- **Positive regression:** after one process pass, NAV rises by the premium but the income/crop-sales ledger accounts stay at zero; after a sale, income increases exactly once by the realised premium.
- **Negative regression:** a graded lot that spoils before sale reverses the entire booked premium (income net zero for that lot), and no cash is minted.

## PH-A4 (Medium) — `PostharvestLineState.conditionPct` is dead state; the condition gate can never fire

**Where (source-verified):** `src/farmbench/engine/postharvest.ts#PostharvestLineState.conditionPct` is written only once, as `100`, in `buildPostharvestLine` (`:384-390`). `processHarvestLot` tests `line.conditionPct <= 0` (`:509`), and `invariants-extra.ts` (`:164-169`) bounds it, but no writer anywhere decays it (no postharvest wear pass in `labor-system.ts#runNightDomainPasses`, which calls only `advancePostharvestNight` at `:535`). The sibling automation/infrastructure assets do have nightly wear and repair; postharvest lines do not.

**Why it matters:** the "capital line with condition" contract advertised in `lat.md/crop-operations.md` and the structure's `condition: 100` field are cosmetic. The rejection branch at `:509` is unreachable through public tools, so a worn/broken line is a hidden impossibility rather than a managed state (prompt stages 1, 2, 8).

**Fix (exact file/symbol):** either (a) add an `advancePostharvestLineWearNight` in `postharvest.ts` invoked from `labor-system.ts#runNightDomainPasses` next to `advancePostharvestNight` (`:535`), plus a `repair_postharvest_line` tool that restores condition and posts the priced repair; then make `:509` return a specific code with `enablingTool: 'repair_postharvest_line'`; or (b) if condition is intentionally static, delete the dead `<= 0` gate at `:509` and document `conditionPct` as a fixed capital-quality stamp in `lat.md/crop-operations.md` (docs change is for a follow-up, not this audit).

- **Positive regression:** with wear enabled, a line's condition declines across nights, a worn line is refused with a named repair tool, and repair restores processing.
- **Negative regression:** a freshly built line still processes at full capacity; the invariant at `invariants-extra.ts:164-169` still rejects a negative or non-finite condition.

## PH-A5 (Low) — `gradedLotPriceCentsPerKg` is not the sale-price authority and its unit label is misleading

**Where (source-verified):** `src/farmbench/engine/value-added-processing.ts#gradedLotPriceCentsPerKg` (`:462-468`) returns `Math.round(lot.valueCents / lot.quantity)` — i.e. cents per *native lot unit* (bushel, pound, bunch, kg), not per kg. Its only consumer is `src/farmbench/tools/registry/market-channels.ts:852`, where the value is **echoed** as `gradedRegisterPriceCentsPerKg` in the success payload (`:1347-1349`); it never sets `price`. The actual payable price at `sell_direct` comes from `market-sale-paths.ts#settledLotPriceCents` (`:1204-1244`) over `lot.valueCents` and the market quote; at `sell_product`/spot/elevator it comes from `finishedGoodPriceCentsPerKg` or `sellSpotLot`.

**Why it matters:** the prompt's premise that `gradedLotPriceCentsPerKg` is "the only authority" is not true of current source. The intended property still holds — the real price is engine-controlled and caller prices are echoed as ignored — so this is helper/readout drift, not a caller-mint path.

**Fix (exact file/symbol):** either make `gradedLotPriceCentsPerKg` the authority by feeding it into `settledLotPriceCents` as `valueCentsPerUnit` for `-GRADED` lots in `market-channels.ts#sell_direct`, or rename the helper to `gradedLotBookValuePerUnit` and rename the readout field to `gradedRegisterPricePerUnit` (with `unit: lot.unit`) in `market-channels.ts:1347-1349`. Keep the caller-price filter (`FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `:924-932`) unchanged.

- **Positive regression:** a graded bushel lot's readout price is labelled per bushel and equals the settled per-unit price; a seller-supplied `priceCents`/`price_cents` is echoed in `ignoredArgs`.
- **Negative regression:** a caller cannot raise the payable price by passing a price argument at any graded-lot outlet.

## PH-A6 (Low) — Shelf-life alert is one day behind the sale/processing gate

**Where (source-verified):** `src/farmbench/engine/observe-alerts.ts#postharvestAlerts` (`:2458-2503`) fires a graded-lot shelf-life alert only when `ageDays > shelfLife` (`:2490`). The single expiry authority `value-added-processing.ts#gradedLotExpired` (`:446-453`, `gradedLotExpiryDay` `:428-443`) blocks sale, processing and Night write-down at `nowDay >= gradedAt + shelfLife`.

**Why it matters:** on the exact expiry day the lot is already unsellable/unprocessable but the alert that names `sell_direct` / `dispose_expired_finished_good` is absent — a narrow observability gap at the boundary that matters most.

**Fix (exact file/symbol):** in `postharvest.ts`/`observe-alerts.ts#postharvestAlerts`, replace the local `ageDays > shelfLife` predicate with the shared `gradedLotExpired(graded, state.clock.yearIndex * 365 + state.clock.day)` (already imported at `observe-alerts.ts:199`), keeping `spoiled` and the enabling-tool text as-is.

- **Positive regression:** a lot graded at day 10 with `gradedShelfLifeDays: 7` raises the shelf-life alert on day 17 (the same day the sale gate blocks).
- **Negative regression:** a fresh lot on day 11 raises no shelf-life alert; a spoiled lot still names `dispose_expired_finished_good`.

## PH-A7 (Low) — The eight-line record cap is structurally unreachable

**Where (source-verified):** `MAX_POSTHARVEST_LINES = 8` (`postharvest.ts:177`) guards `buildPostharvestLine` (`:378-379`) and the invariant (`invariants-extra.ts:152-154`). But `buildPostharvestLine` refuses a repeat kind with `ALREADY_INSTALLED` (`:375-377`), and `POSTHARVEST_LINES` has exactly five kinds (`:46-102`). The maximum public-tool line count is therefore five, so `code: 'RECORD_CAP_EXCEEDED'` is dead and the advertised eight-line guard can never trigger.

**Why it matters:** prompt stage 8 asks the eight-line cap to be enumerated as a failure mode; source-first it cannot be reached through the public surface. Informational/drift rather than a blocker.

**Fix (exact file/symbol):** either lower `MAX_POSTHARVEST_LINES` to the number of published kinds (`5`) and update `lat.md/crop-operations.md`/`README` accordingly, or (if multiple lines per kind are intended) move the per-kind `ALREADY_INSTALLED` guard behind an explicit `allowDuplicateKind` argument and keep the eight-line cap live. Do not merely delete the cap — the invariant still needs a bound.

- **Positive regression:** with duplicates allowed, a sixth build returns `RECORD_CAP_EXCEEDED` with no ledger post; with the current design, a repeat `wash_pack` build returns `ALREADY_INSTALLED`.
- **Negative regression:** a fifth distinct kind still builds and the invariant accepts exactly the bounded set.

## Resolved since prior audit (do not re-report as open)

These were checked against current source and are **confirmed resolved**; they are recorded here only so a future run does not re-open them.

- **PH-01 (graded-lot expiry laundering / outlet enforcement)** — the prompt's post-remediation note says `gradedLotSaleGate` runs only at `sell_direct` and community, **not** at spot/elevator/logistics. Current source contradicts that: `gradedLotSettlementBlock` (a wrapper over `gradedLotSaleGate`, `value-added-processing.ts:527-545`) is called by `sellSpotLot` (`engine/markets.ts:994`), the Night fill (`market-system.ts:1539`), the elevator/logistics ticket (`tools/registry/logistics.ts:1536`), and value-added intake (`value-added-processing.ts:903-908`); direct and product add explicit `gradedLotSaleGate` checks (`market-channels.ts:854`, `markets.ts:186,212,1019`); community at `community.ts:415`. `[source-verified]` resolved.
- **PH-02 / PH-04 (grade / caller-price drift)** — `postharvest.ts#postharvestProduceGrade` (`:107-126`) derives grade from persisted storage loss, bruise and chilling with no caller price argument; `crop-quality.ts#harvestGradeForCrop` (`:2738-2752`) derives grade from persisted crop measurements through `publishedTestWeightBandForCrop` (`:2669-2685`). `[source-verified]` resolved.
- **WP-P01 labour-rate unit** — `processHarvestLot` charges `labourMinutesPerKg * consumedKg * POSTHARVEST_LABOUR_CENTS_PER_MINUTE` with **no** `/60` (`postharvest.ts:594-598`), so the per-minute constant is no longer treated as per-hour. `[source-verified]` resolved.
- **Pending-spoilage alert constant** — `observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (`:2226`) drives the pending value-added expiry alert (`:2241-2249`), and postharvest lots have their own `postharvestAlerts` (`:2458`). `[source-verified]` resolved. (PH-A6 above is a separate one-day-boundary gap, not this drift.)
- **PH-11 partial (structure/line lifecycle coupling)** — `structures.ts#structureInUse` now blocks sale of a live line's structure via `postharvestLineForStructure` (`:85-91`). The "name a decommission tool" half remains broken and is re-reported as **PH-A2**; the sale-side hijack itself is resolved.
- **Prior folder `F-01..F-04`** — `[historical]` lead only. `F-02` (`PRECONDITION_FAILED` catch-all) and `F-03` (ambiguous `UNKNOWN_ID`) are deliberately not re-raised here: the codes are canonical/registered and the structured `data` already carries `lotId`/`reservedCropShareQuantity`/`enablingTool`. `F-04` (two 7-day constants) is resolved by explicit names and separate readouts (`POSTHARVEST_PROCESSING_WINDOW_DAYS` vs `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, both published through status/observation). `F-01` is re-derived independently as **PH-A3** from current source.
