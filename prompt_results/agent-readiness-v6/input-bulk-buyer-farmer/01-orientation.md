# Stage 1 — Orientation (quotes, macro signals, stock, tank, deliveries, shock warnings)

**Stage verdict: Fully functional (with one Low observation defect, OBS-01).** An agent can ground itself before buying: the read tools are phase `'*'`, state-derived, and disclose quotes, stock, tank reserves and incoming deliveries. No runtime probe was performed.

## Gate assessment

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | Pass — one `get_input_market` entry, domain `markets`, phase `'*'`; `get_observation`/`get_inventory` in the observe group, all `'*'`. | source-verified `tools/registry/markets.ts:2020-2082`; `lat.md/tool-catalog.md:13-15` |
| Reachable | Pass — `'*'` phase, no domain prerequisite, no cash/cert gate for reads. | source-verified `tools/registry.ts#availableToolsForState:1054-1088`, `providerVisibleTools:968-969` |
| Executed | Pass — read-only handler returns `{state, code:'OK', data}`; no mutation. | source-verified `markets.ts#get_input_market.invoke:2029-2080` |
| Effective | Pass — data derives from catalog, live inventory, scheduled deliveries, shock records and market state. | source-verified `tools/registry/market-input-quote.ts#inputMarketQuote:65-223` |
| Observable/recoverable | **Partial** — `get_input_market` reports `inTransit`, `etaTick`, `available`, `rationingPct`, `shockIds`, `ignoredArgs`; observation reports yard litres and machine reserves; but `logistics.pendingInputs` counts the stale `input_order` kind, so real `input_delivery` orders are invisible in that field (OBS-01, Low). | source-verified `observe.ts:334-345` (line 342) |
| Settled/durable | N/A for reads; the underlying state they report is settled in stages 3/4. | source-verified |
| Repeatable/economical | Pass — read-only, idempotent by construction; dispatcher content-addressed idempotency also caches reads. | source-verified `runner/dispatcher.ts#invokeTool:944-966`, `idempotencyKey:922` |

## Complete trace

- **Public tool / exact schema:** `get_input_market`, domain `markets`, action `get_input_market`, phase `'*'`, no declared `inputSchema` → provider surface from `fallbackArgKeysFor` with read-tool narrowing; `ignoredMarketReadArgs` echoes unsupported product/supplier filters in `ignoredArgs` (`markets.ts:2033`, `2076`). `get_observation` and `get_inventory` are observe-domain `'*'` cumulative/paged reads (`lat.md/tool-catalog.md:13-15`).
- **Registration / availability:** single entry in `marketsToolEntries`; `TOOL_REGISTRY` sorts by fractional order and asserts name uniqueness (`tools/registry.ts:844-845, 908-917`); `isAgentAdmitted` requires `placeholder !== true && agentSafe !== false` (`:962-964`).
- **Handler:** `markets.ts:2029-2080` builds `commodityMove = commodityReferenceMovePct(corn price, corn profile base)`, calls `inputMarketQuote` for every catalog product, sums `available` and max `discountCents`, attaches `activeShocks`, `marketStatus.rhythm/events`, `inputMarketExtras` (in-transit prepaid exposure and seed alerts).
- **Engine mutation:** none (read).
- **Scheduler/Night caller:** none for the read; the state it displays is written by the stage-3/4 Night passes described below.
- **Persisted state / invariants:** reads `state.inventory`, `state.scheduled`, `state.extendedSystems.inputMarket.stock`, `state.supplyShocks.records`, `state.market`; `assertStateInvariants` asserts unique inventory/scheduled ids and safe finance (`state/invariants.ts:1357-1401`), `assertAdvancedSystemsState` asserts supply-shock state (`invariants-advanced-systems.ts:309-325`).
- **Observation / alert:** `observe.ts:266-302` publishes `fuel.yardDieselL`, `yardCapacityL`, per-machine `fuelL/reserveL/usableFuelL/lowReserve/alertCode`, `quoteCentsPerL`, `deliveryFeeCentsPerL`, `elevatorPumpPremiumCentsPerL`, `bulkTiers`, `enablingTool:'refuel'`. `inputMarketQuote` publishes `onHand`, `inTransit`, `etaDay/etaYearIndex/etaTick`, `capUnits`, `available`, `rationingPct`, `substitutes`, `shockIds` (`market-input-quote.ts:180-222`). `get_observation` carries `cashFlow` (the payable wall) and notices/deadlines (`observe.ts#buildObservation:4013-4082`).
- **Ledger / NAV:** none for the read; `cashFlow` originates from `upcomingObligationItems` (stage 6).
- **Exact source symbols:** `tools/registry/markets.ts#marketsToolEntries#get_input_market`, `tools/registry/market-input-quote.ts#inputMarketQuote`, `tools/registry/market-input-read.ts#inputMarketExtras`, `engine/input-market.ts#commodityReferenceMovePct`, `engine/observe.ts#buildObservation`, `engine/supply-shocks.ts#activeSupplyShocks`.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Current quotes and bulk tiers are visible pre-purchase | `market-input-quote.ts#inputMarketQuote:180-222` (`unitPriceCents`, `bulkDiscounts`, `available`, `capUnits`); catalog `manifest.json:61-73,84-97,117-126` | source-verified |
| Macro signal (corn deviation), stock and ETA are visible | `markets.ts#get_input_market:2041-2057`; `market-input-quote.ts:136-179,197` | source-verified |
| Tank reserves, yard litres, shock warnings and enabling tools are visible | `observe.ts:266-302`, `observe.ts#buildObservation:4013-4082` | source-verified |
| Read tools cannot drift from settlement caller labels | `runner/tool-validation.ts#validateToolArgs:252-327` ignores/echoes attestation keys; `dispatcher.ts#assertSourceDerivedArgs:1061` | source-verified |
| Pending-input observation undercounts real deliveries | `observe.ts:342` filters `kind === 'input_order' \|\| 'fuel_delivery'` while writers use `input_delivery` (`input-market.ts:911`, `machinery-logistics.ts:1300`) | source-verified (OBS-01) |
| No runtime probe confirms the dispatcher actually served these reads today | operator prohibition; see `verification.md` | not re-probed |

## Findings raised here

- **OBS-01 (Low)** — `observe.ts` `logistics.pendingInputs` uses stale `input_order` kind. Fix/regressions in `findings-and-fixes.md`.
