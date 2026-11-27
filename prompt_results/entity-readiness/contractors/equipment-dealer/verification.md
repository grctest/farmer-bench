# Verification record — equipment dealer

## Scope and method

- Single standalone audit of the prompt `plan-prompt/contractors-22-equipment-dealer.md`.
- Worked only inside `/workspace/farmer-bench`; wrote only to `entity-readiness/contractors/equipment-dealer/`. No sibling folder was touched.
- Read the prompt in full, then all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. `lat.md/negotiation.md`, `lat.md/equipment.md` and `lat.md/sales-and-auctions.md` are absent; their topics were traced in source and in `lat.md/machinery-labor.md` / `lat.md/events-markets.md`.
- Current implementation map used as instructed: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used for status.
- Source-first: all findings were derived from current `src/` and catalog data before any prior audit was considered; no prior `agent-readiness*/`, `code-quality*/`, sales or environmental report was read.

## Parameters recorded for evidence

| Parameter | Value |
|---|---|
| Seed | `equipment-dealer-audit-2026` (fixed, recorded) |
| Ruleset | `standard` (`src/farmbench/engine/run-config.ts`) |
| Opening scenario | `standard` / canonical `buildStartingState` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days, 4 phases/day, 1460 ticks (`src/farmbench/engine/clock.ts`, `src/farmbench/engine/tick.ts#runTick`) |
| Runtime evidence | **None** — no dispatcher probe, no native provider call, no fixed-seed 365-day run |

These parameters frame the source-derived arithmetic only; no runtime success is attributed to them.

## What was verified (source-verified)

1. **Registry plumbing:** `TOOL_REGISTRY` assembly (`src/farmbench/tools/registry.ts:113-193`), duplicate-name throw (`:431-441`), `providerVisibleTools` (`:520-522`), `exportToolSchemas` (`:586-644`), `availableToolsForState` (`:498-517`), phase predicate (`src/farmbench/tools/registry-types.ts:118-126`), dispatcher validation/normalization (`src/farmbench/runner/dispatcher.ts:1169, 1385-1389`; `src/farmbench/runner/tool-validation.ts:39-71`; `src/farmbench/tools/registry-types.ts:206-293`).
2. **Advice source identity:** `src/farmbench/engine/info-network.ts:100-108` matches accuracy 0.65 / bias 0.20 / 0¢ / 0-day / 0.25 h / seller conflict; single handler `src/farmbench/tools/registry/info-advice.ts:44-276`.
3. **Lead time and delivery:** catalog `src/farmbench/catalog/data/equipment.json` per-machine `lead_time_days`; `equipmentLeadTimeDays` (`machinery.ts:348-365`), `dayOrdinal`/`machineDelivered` (`machinery.ts:367-398`), Night notice (`machinery-system.ts:843-860`), activation/capacity gates (`registry-work-order-activation.ts:131-138`, `scheduler/capacity.ts:66, 92`).
4. **Pricing and fees:** catalog purchase/used prices, `factoryOptionsAdjustments` (`machinery.ts:728-737`), `dealerRepairQuoteCents` (`machinery.ts:605-615`), `AUCTION_COMMISSION_RATE` / `AUCTION_RELIST_COST_CENTS` / `auctionSettlement` (`machinery.ts:1107-1115, 1300-1319`), loan constants (`tools/registry/machinery.ts:79-80`) and `issueTermLoan` (`finance.ts:368-418`).
5. **Settlement and scoring:** `postLedgerEntry` (`ledger.ts:132-190`), `applyEffects` cash recompute (`effects.ts:104-139`), NAV machinery/term-loan buckets (`scoring.ts:461-464, 501-505`), accrued interest (`scoring.ts:1065-1073`), invariants (`state/invariants.ts:696-710, 795-799, 896-905`).
6. **Observation:** `get_machinery_status` fields (`tools/registry/machinery.ts:239-300`), marketing advice slice (`observe-views.ts:925-939`), `get_info_network` advice sources (`tools/registry/info-economy.ts:119-126`).
7. **Absences (searched, not inferred):** no `engine/quote.ts`, no `equipmentDealerQuote`, no `engine/info-network.ts#get_advice` function, no `dealer` in `COUNTERPARTY`, no dealer negotiation profile, no calibration-kit symbol, no cancel/return machine tool.

## What was NOT verified

- No dispatcher or native tool call was executed; no `get_advice`, `buy_machine`, `repair_machine`, or auction path was observed at runtime. Runtime behavior is **not re-probed**.
- No `bun test`, no `bun run check` / full check chain, no `reference:year`, no live provider.
- No fixed-seed 365-day dealer run; terminal-state durability and entity profitability are source-reasoned only (economic verdict **Not verifiable**).
- `lat check` was not run: no `lat.md/` content was changed, and the audit prompt forbids modifying design docs. The post-task `lat.md/` update in `AGENTS.md` is conditional on implemented functionality changes, which this read-only audit did not make.

## Evidence labels used

| Label | Used for |
|---|---|
| `source-verified` | Every stage-matrix row and every finding in this folder. |
| `committed-artifact` | The published scripted-year baseline referenced in stage 12, explicitly dated and not treated as proof of current dealer behavior. |
| `runtime-probed` | Not used; no runtime probe was authorized. |
| `historical` | Not used; prior audits were not consulted for status. |

## Gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 | Partial | Pass | Pass* | Pass | Pass | Pass | Pass |
| 2 | Pass | Pass | Pass* | Partial | Pass | Pass | Pass |
| 3 | Pass | Pass | Partial | Partial | Fail | Pass | Pass |
| 4 | Partial | Pass | Pass* | Pass | Pass | Pass | Pass |
| 5 | Pass | Pass | Pass* | Pass | Fail | Pass | Partial |
| 6 | Pass | Pass | Pass* | Partial | Partial | Pass | Partial |
| 7 | Partial | Partial | Pass* | Pass | Pass | Pass | Pass |
| 8 | Partial | Pass | Pass* | Partial | Partial | Pass | Fail |
| 9 | Pass | Pass | Pass* | Pass | Caveat | Pass | Pass |
| 10 | Pass | Pass | Pass* | Pass | Pass | Pass | Pass† |
| 11 | Pass | Pass | Pass* | N/A | Pass | Pass | Pass |
| 12 | Pass | Pass | Pass* | Pass | Partial | Pass | Partial |
| 13 | Pass | Pass | Pass* | Pass | Partial | Pass | Fail |

`*` source-verified only, not runtime-probed. `†` single cycle; ED-01 affects a second financed cycle after a sale.

## Compliance with hard constraints

- No source, test, catalog, configuration or `lat.md/` file was modified.
- No file outside `entity-readiness/contractors/equipment-dealer/` was written.
- No network/web access was used.
- No implementation or fix was applied; all fixes are proposals in `findings-and-fixes.md`.
