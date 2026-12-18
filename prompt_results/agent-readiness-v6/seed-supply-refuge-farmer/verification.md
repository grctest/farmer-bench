# Verification — seed-supply and refuge farmer (v6 re-audit)

## 1. Run context and method

- **Seed:** N/A — no run executed. **RulesetId:** N/A. **Opening scenario:** N/A. **Horizon:** 365 days / 4 phases / 1,460 ticks as the frozen design constant (`lat.md/simulation.md:47`; `core/calendar.ts`).
- **Authorization:** the operator forbids tests, test harnesses, CI checks and a fixed-seed dispatcher probe. Therefore **runtime behavior was not re-probed**; no `bun test`, no dispatcher probe, no live model provider.
- **Method:** read the focused non-test design docs under `lat.md/` plus root `README.md`/`CHANGELOG.md` first, then re-derived current behavior from `src/farmbench`: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of every named helper. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental reports were consulted only **after** current-source analysis, as historical leads for finding IDs (explicitly `identity-preserved-contract-grain-farmer`, `variety-selection-farmer`, `testing-readiness/product-boundary-probe`).
- **Evidence labels used:** **source-verified** (current `src`/docs read this audit), **committed-artifact** (dated repo artifact such as `CHANGELOG.md`, used as dated evidence only), **historical** (prior report, never as current-status proof), **runtime-probed** (none in this report).

## 2. Gate-by-gate verification (prompt §3 definition)

A stage is **fully functional** only if all applicable gates pass.

| Gate | What was checked | Result |
|---|---|---|
| **Exposed** — exactly one registry entry, correct phase/domain, provider-visible, exported schema admits every handler key/alias/alternative, no placeholder/shadow | Single `name:` hit for `order_input`, `cancel_input_order`, `relicense_seed`, `get_input_market`, `get_observation`, `get_inventory` across `src/farmbench/tools`; `inputsToolEntries`/`marketsToolEntries` phases M/A/E or `*`; `providerVisibleTools`/`exportToolSchemas` admit them; `input-schema-fallbacks.json` + `schemaWithExtraArgs` + `TOOL_ARG_ALIASES` admit product/item, quantity/qty, supplier, variety, delivery, refuge, seed-lot aliases | **Pass** (all stages) |
| **Reachable** — `availableToolsForState`, domain/opening prerequisites, phase locks, capacity, inventory, cash, certifications, enabling tools | No `available`/`prerequisite` on the input tools, so opening-state M/A/E admission; `get_input_market` phase `*`; COD/cash and domain gates are state-derived and disclosed; signed-contract prerequisite exists but cannot carry a refuge document (M-64-2) | **Pass** for ordering; **fails** for refuge activation (M-64-2) |
| **Executed** — dispatcher validation/normalization/idempotency, real handler, synchronous mutation, work-order binding, scheduler/Night | `validateToolArgs` (Ajv + `unsupportedArgs`), `normalizeToolArgKeys` alias mirroring, `invokeTool` routing; `placeInputOrder`/`cancelInputOrder` mutate state; `deliverDueInputOrders` runs from `market-system.ts:987` (morning-gated); planting binds via `maybeActivateCropWorkOrder(requireRunnable:true)` and consumes seed once (`scheduler/index.ts:1448`) | **Pass** (SS-01/SS-04 resolved) |
| **Effective** — intended variable changes; dependent reads consume persisted truth; all sale outlets share gates | Catalog-derived prices/fills; named lot persisted; seed consumed from real inventory only; caller price/stock keys rejected/echoed; steward check reads persisted `traitLicensed`, not caller labels | **Pass** for seed supply/stewardship; **fails** for refuge (M-64-2/M-64-3) and seed shocks (SS-05) |
| **Observable and recoverable** — observations, status, alerts, deadlines, next enabling tool; specific non-destructive rejections; retry works | `get_input_market` discloses quotes, ETAs, stock, shocks, refuge terms, shortages; specific codes `UNKNOWN_ID`, `VALIDATION_ERROR`+`acceptedBand`, `STOCK_OUT`, `INSUFFICIENT_FUNDS`, `NEEDS_INPUT_DELIVERY`, `LICENSE_REQUIRED`. **But** `get_observation.pendingInputs` filters a dead kind (SS-06); `relicense_seed` retry is destructive (SS-07) | **Partial** |
| **Settled and durable** — cash/receivables/inventory/NAV post once; invariants/snapshots survive tick/phase/year; scoring includes assets/liabilities | `PO-` ids from postings length, cancellation marker, `inputMarketSeedConsumption.workOrderIds`; prepaid at order, inventory at delivery, NAV par for prepaid/inventory (`scoring.ts:812-814, 1064`); `state/invariants.ts` enforces uniqueness/safe-int/cash; forward day rolls into next year (`placeInputOrder:892-897`) | **Pass** |
| **Repeatable and economical** — second cycle works, guard paths fail safely, fixed-seed 365-day run reaches terminal without harness faults | Source shows repeat ordering, unique ids, once-only consumption, forward-year rollover; guard paths mostly safe. **Not runtime-probed** (no dispatcher probe). Non-repeatable fine (SS-07); 0.9 fill mislabeled (SS-08); no seed shock (SS-05). Economic viability is **not verifiable** for this persona from source alone | **Partial / not verifiable** |

## 3. Per-stage verdicts

| Stage | Verdict | Blocking/partial causes |
|---|---|---|
| 1. Orientation | Partially functional | SS-06 |
| 2. Ordering | Fully functional (economic caveats) | SS-08, SS-05 (branches dead), M-64-2 (advisory) |
| 3. Refuge | Not functional | M-64-2, M-64-3 (SS-09 doc drift) |
| 4. Shocks | Not functional for seed | SS-05 (SS-08 notice) |
| 5. Caps | Fully functional (caveat) | SS-08 |
| 6. Stewardship | Fully functional | SS-07 |
| 7. Profit | Partially functional / not verifiable economically | SS-08, SS-05, SS-06 |

**Overall: Partially functional. Technical support: Partially functional. Economic viability: Not verifiable for this persona from source alone.**

## 4. Specific verifications requested by the prompt

- **Registry/dispatch parity (`inputs.ts#inputsToolEntries`, `markets.ts#marketsToolEntries`, `TOOL_REGISTRY`, `exportToolSchemas`, `TOOL_ARG_KEYS_BY_NAME`, `fallbackArgKeysFor`, `TOOL_ARG_ALIASES`, `validateToolArgs`, `invokeTool`):** source-verified. All handler keys for `order_input` are present in `input-schema-fallbacks.json tools.order_input`; `relicense_seed`'s `seed_lot_id` is admitted via `V6_HANDLER_ARG_KEYS:1142` and mirrored by `TOOL_ARG_ALIASES`. No duplicate registration found.
- **Prices/fills not caller-forged (`macroAdjustedUnitPriceCents`, `supplierOrderFill`, `INPUT_STOCK_CAPS`, `seedOrderDepositCents`, `placeInputOrder`, `deliverDueInputOrders`):** source-verified. Caller `supplierStockUnits` ignored + echoed (`input-market.ts:682-683, 1021`); price from catalog base (`:662, 757-813`); deposit 10% (`:311-321, 1011`).
- **Shock integration (`createSupplyShockSystem`, `supplyShockPriceMultiplier`, `rationedSupplyQuantity`, `activeRationingShock`, `createStandardSystems`):** source-verified — enabled by `catalogSystemOptions` (M-64-1 resolved) but **does not reach seed** (SS-05).
- **Refuge/stewardship (`refugeOrderGate`, `REFUGE_REQUIRED_PCT`, `refugeComplianceMet`, `stewardshipAudit`, `postStewardshipFine`, `seedRateSeedsPerAcre`):** source-verified — helper arithmetic correct and consistent at 20%/50,000c; refuge activation impossible (M-64-2/M-64-3); trait stewardship live.
- **Planting reach (`requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder`, `inputMarketObservation`, `createPlantingWorkOrder`, `maybeActivateCropWorkOrder`, `runScheduler`):** source-verified — once-only consumption (SS-01 resolved) and shortage recovery work; planting-side refuge block unreachable (M-64-3).
- **Observation/settlement/durability (`buildObservation`, `postLedgerEntry`, `assertStateInvariants`, `assertAdvancedSystemsState`, `scoreFarmRun`):** source-verified — prepaid/inventory at par, unique ids, safe-int quantities, cash/ledger agreement; `buildObservation` pending-input filter drift (SS-06).

## 5. Current positions of the still-open items (re-audit guard)

- **M-64-2** — current symbol owner `src/farmbench/engine/input-market.ts#programmeRequiresRefuge` (`:1162-1164`) and `#refugeRequirementForSeedProduct` (`:1167-1206`), with the unsatisfiable `documents` seam in `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:667-1029` and `src/farmbench/tools/registry/markets-specialty.ts#file_specialty_document:579-612`.
- **M-64-3** — current symbol owner `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:1618-1660`, delegating to `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck:329-389` → `#refugeOrderGate:1253-1333`.
- **Resolved M-64-1, SS-01, SS-04** — confirmed at current symbols (see README / findings-and-fixes). Not re-reported open.

## 6. Limits of this audit

- No runtime probe: no claim that a fixed-seed dispatcher path succeeds, that a 365-day run reaches terminal state, or that this persona turns a profit.
- No tests were run, per operator instruction.
- Source-derived arithmetic can establish the dead refuge activation condition and the absence of a seed shock definition; it cannot establish runtime success.
- Committed artifacts (`CHANGELOG.md:153`, prior reports) are dated evidence only; all "current" claims come from `src/farmbench` and focused `lat.md/` docs read in this audit.
- No source, test, catalog, config or `lat.md/` file was modified; only markdown files in `prompt_results/agent-readiness-v6/seed-supply-refuge-farmer/` were written.
