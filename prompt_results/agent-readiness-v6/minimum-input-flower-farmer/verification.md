# Verification — minimum-input flower farmer (v6 re-audit)

## 1. Run context and method

- **Seed:** N/A — no run executed. **RulesetId:** N/A. **Opening scenario:** N/A. **Horizon:** 365 days / 4 phases / 1,460 ticks as the frozen design constant (`lat.md/simulation.md`; `core/calendar.ts`).
- **Authorization:** the operator forbids tests, test harnesses, CI checks and a fixed-seed dispatcher probe. Therefore **runtime behavior was not re-probed**: no `bun test`, no dispatcher probe, no live model provider. Seed-1 profitability or generic reference profitability is not used as evidence for this persona.
- **Method:** read the focused non-test design docs under `lat.md/` plus root `README.md`/`CHANGELOG.md` first, then re-derived current behavior from `src/farmbench`: `TOOL_REGISTRY` (`tools/registry.ts:844`) → `providerVisibleTools`/`exportToolSchemas` (`:968`, `:1157`) → `availableToolsForState` (`:1054`) → `validateToolArgs`/`normalizeToolArgKeys` (`runner/tool-validation.ts:252`, `tools/registry-types.ts`) → `invokeTool` (`runner/dispatcher.ts:1361`) → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of every named helper. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental reports were treated only as historical leads for finding ids; no prior report exists in this target folder, so the "Resolved since prior audit" list comes from the prompt's own post-remediation note and was re-checked against current source.
- **Evidence labels:** **source-verified** (current `src`/docs read this audit), **committed-artifact** (dated repo artifact such as `CHANGELOG.md`, used as dated evidence only), **historical** (prior finding ids, never current-status proof), **runtime-probed** (none in this report).

## 2. Gate-by-gate verification (prompt §3 definition)

A stage is **fully functional** only if all applicable gates pass.

| Gate | What was checked | Result |
|---|---|---|
| **Exposed** — exactly one registry entry, correct phase/domain, provider-visible, exported schema admits every handler key/alias/alternative, no placeholder/shadow | Single `name:` hits for `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation`, `order_input`, `plant_field`, `scout_field`, `harvest_field`, `process_harvest_lot`, `get_storage_status`, `sell_direct`, `sell_product`, `build_structure`, `settle_florist_demand`; phases `*` or M/A/E; `providerVisibleTools`/`exportToolSchemas` admit them; alias normalization and `TOOL_ARG_KEYS_BY_NAME`/`V6_HANDLER_ARG_KEYS` admit handler keys | **Pass** (all stages) |
| **Reachable** — `availableToolsForState`, domain/opening prerequisites, phase locks, capacity, inventory, cash, certifications, enabling tools | No opening-state domain prerequisite for flowers; seed inventory gate returns `INSUFFICIENT_INVENTORY` with `enablingTool: order_input`; cut window re-checked at completion; **but** `flowerCoolingGate` blocks whole-field harvest, `hold_flowers` and `sell_direct` (MI-10); solo owner cut blocked (MI-13) | **Fails** for stages 4, 6, 7 |
| **Executed** — dispatcher validation/normalization/idempotency, real handler, synchronous mutation, work-order binding, scheduler/Night | `validateToolArgs` + `normalizeToolArgKeys` + `invokeTool`; `placeInputOrder`, `applyFlowerHarvestCompletion`, `processHarvestLot`, `sellSpotLot` mutate state; `runScheduler` consumes seed and binds labour; Night `advanceStoredCropQuality`, `advancePostharvestNight`, `postFlowerCoolerOperatingCost`, `advanceFlowerEnterpriseNight` run | **Pass** |
| **Effective** — intended variable changes; dependent reads consume persisted truth; all sale outlets share gates | Withheld inputs degrade `dailyQualityProduct`/`cumulativeQuality` → grade → settled price; caller price/grade echoed as ignored; **but** flower heat grade branch dead (MI-12); `sell_direct` vs `settle_florist_demand` gates disagree (MI-11) | **Partial** |
| **Observable and recoverable** — observations, status, alerts, deadlines, next enabling tool; specific non-destructive rejections; retry works | `get_input_market`/`get_field_status`/`get_observation`/`get_profit_levers`/`get_storage_status`/`get_flower_enterprise` disclose state; specific codes `COOLING_REQUIRED`, `COOLER_FULL`, `UNACCEPTED_GRADE`, `INSUFFICIENT_INVENTORY`, `OPERATOR_EXHAUSTED`, `PPE_REQUIRED`, `CAPACITY_EXCEEDED`; expiry notices deadline-walled | **Partial** (MI-14 guidance gap) |
| **Settled and durable** — cash/receivables/inventory/NAV post once; invariants/snapshots survive tick/phase/year; scoring includes assets/liabilities | Balanced `postLedgerEntry`; once-keys for cut labour, cooler operating, graded spoilage, florist settlement; `assertStateInvariants`, `assertHistoryAndGradedLots`, `assertFlowerCutRolloverReplay`; `scoreFarmRun`/`computeNav` dual basis incl. growing-flower remaining cuts | **Pass** |
| **Repeatable and economical** — second cycle works, guard paths fail safely, fixed-seed 365-day run reaches terminal without harness faults | Source shows repeat cuts, unique lot ids, once-posting, guard refusals; **not runtime-probed**; persona economic viability **not verifiable** from source alone | **Partial / not verifiable** |

## 3. Per-stage verdicts

| Stage | Verdict | Blocking/partial causes |
|---|---|---|
| 1. Orientation | Fully functional | MI-14 (Low, guidance only) |
| 2. Cheap establishment | Fully functional | — |
| 3. No-spray/no-fert tending | Partially functional | MI-12 |
| 4. Hand cutting | Partially functional | MI-13; MI-10 |
| 5. Lean grading | Fully functional | — |
| 6. Frugal holding | Not functional for a no-cooler farm | MI-10, MI-11, MI-14 |
| 7. Low-price direct sale | Partially functional | MI-10, MI-11 |
| 8. Profit/repeatability | Partially functional / not verifiable economically | MI-10..MI-14 |

**Overall: Partially functional. Technical support: Partially functional. Economic viability: Not verifiable for this persona from source alone.**

## 4. Specific verifications requested by the prompt

- **Registry/dispatch parity** (`TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`, `normalizeToolArgKeys`, `TOOL_ARG_KEYS_BY_NAME`, `invokeTool`): source-verified. One registration per persona tool; dispatcher normalizes immediately before invoke; unsupported declared keys are rejected/echoed. No duplicate/shadow registration found.
- **Cheap seed & direct seeding** (`inputsToolEntries`, `placeInputOrder`, `seedOrderDepositCents`, `supplierOrderFill`, `CROP_IDS`, `seedRateSeedsPerAcre`, `createPlantingWorkOrder`, `applyCropWorkOrderCompletion`, `requireSeedInventoryForPlantOrder`): source-verified. Deposit 10 %, short fill engine-derived, whole-number seed units, once-only consumption; plugs are optional (`TRANSPLANT_CROPS` includes both flower ids — HI-04 resolved) and not a hidden prerequisite.
- **Input-withholding effects** (`fieldPestQuality`, `dailyQualityProduct`, `floweringHeatGroup`, `createSprayWorkOrder`, `createFertilizerWorkOrder`, `createAgronomySystem`): source-verified. `fieldPestQuality` and `dailyQualityProduct` are live and degrade without inputs; hand weeding resets weed pressure. `floweringHeatGroup`/`FLOWERING_HEAT_RULES` have flower branches, but the live flower-grade call site omits `floweringHotDays` (MI-12).
- **Hand-cut labour** (`createLaborSystem`, `dailyLaborCycle`, `runScheduler`, `applyCropWorkOrderCompletion`, `postFlowerCutLabour`): source-verified. 48,000c/ac cut labour posts a real `labor`/`cash` line (MI-04 resolved), hours/fatigue/shift cap enforced, unique cut ids; owner-only path blocked (MI-13).
- **Lean grading & holding** (`processHarvestLot`, `buildPostharvestLine`, `advancePostharvestNight`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `gradedLotSaleGate`, `consumeInventoryQuantity`): source-verified. No-line sale of a harvest-graded positive bunch lot works; graded lots get a 7-day dated life and one-time write-down; `flowerCoolingGate` blocks holding (MI-10).
- **Sale & margin** (`marketsToolEntries`, `marketChannelsToolEntries`, `settledLotPriceCents`, `directPremiumPct`, `directCapacityRemaining`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertHistoryAndGradedLots`): source-verified. Caller prices/grades ignored, buyer standing before pricing (AUD-03 resolved), cull bunches admitted (MI-06 resolved), capacity and one-time cash enforced; sale outlets disagree on the cooler gate (MI-11).

## 5. Current positions of the still-open items (re-audit guard)

- **Critical MI-10 (new; supersedes the prior "no cooler-free harvest/holding path" note)** — `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate:435-481`; live callers `crop-completion.ts#applyFlowerHarvestCompletion:1459-1492`, `tools/registry/storage.ts#holdFlowers:1792-1799`, `tools/registry/market-channels.ts#sell_direct:799-814`. Opening template `scenario.ts#flowerCoolerStructureTemplate:165` has no caller. Ambient model `flower-quality.ts#NO_COOLER_TEMPERATURE_C/NO_COOLER_RH_PCT:145-146`, `#advanceFlowerQuality:153-209`.
- **High MI-11** — `src/farmbench/engine/crop-zones.ts#harvestZone:1229-1458` (no cooler gate; no holding stamps) wired by `crop-zone-commit.ts:1081`; alternate outlet `flower-enterprise.ts#settleFloristDemand:470-620` / `tools/registry/diversification.ts:600`.
- **High MI-12** — still-open residue of AUD-02 at current owner `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay:857-870, 920-932` (omits `floweringHotDays`); rule branch exists at `timing-curves.ts#FLOWERING_HEAT_RULES:657-674` and `crop-zones.ts#floweringHeatGroup:1776-1778`.
- **Medium MI-13** — `src/farmbench/engine/labor.ts#postFlowerCutLabour:277-318` and `crop-completion.ts:1509-1518`.
- **Low MI-14** — `src/farmbench/tools/registry/profit-levers.ts:31-76`, `flower-enterprise.ts#flowerEnterpriseObservation:966`, `scenario.ts#flowerCoolerStructureTemplate:165`.
- **Resolved (confirmed at current symbols, not re-reported open):** MI-04 (`crop-completion.ts:1684-1721`, `labor.ts#postFlowerCutLabour:253-361`); MI-06 (`markets.json` `flower_cull.accepted_grades`, `market-channels.ts#gradeAccepted:669-681`); AUD-03 (`market-channels.ts#sell_direct:490-501`); HI-04 (`transplants.ts#TRANSPLANT_CROPS:51-66`); MI-05 (`crop-quality.ts#advanceStoredCropQuality:1302-1312`). AUD-02 is partly resolved (rule/group branches exist) with the residue reported as MI-12.

## 6. Limits of this audit

- No runtime probe: no claim that a fixed-seed dispatcher path succeeds, that a 365-day run reaches terminal state, or that this persona turns a profit.
- No tests were run, per operator instruction; no live model provider was invoked.
- Source-derived arithmetic proves the cooler prerequisite is a hard gate and that the flower heat grade branch has no live caller; it cannot prove a dispatcher path succeeds or a season is profitable.
- Committed artifacts (`CHANGELOG.md`, prior reports) are dated evidence only; all "current" claims come from `src/farmbench` and the focused `lat.md/` docs read in this audit.
- No source, test, catalog, config or `lat.md/` file was modified; only markdown files under `prompt_results/agent-readiness-v6/minimum-input-flower-farmer/` were written.
