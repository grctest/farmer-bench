# Stage 1 — Exposed (identity, catalog, registry)

**Gate.** Exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration. Verify `input_supplier` exists as a catalog id or reputation key with `COUNTERPARTY.inputSupplier` for input purchases.

**Stage result: Pass** for the supplier identity and purchase surface. INS-03 (Low) is a schema-drift caveat on the *read* surface; it does not hide the entity.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `COUNTERPARTY.inputSupplier = 'input_supplier'` | `engine/reputation.ts:16-40` (`:39`) | source-verified |
| Reputation key pre-seeded, not a display name | `engine/reputation.ts#createReputationState:517-526` seeds `Object.values(COUNTERPARTY)`; opening `engine/scenario.ts#buildStartingState:811-815` | source-verified |
| Per-supplier id key | `engine/reputation.ts#inputSupplierReputationKey:366-370` → `input_supplier:<supplierId>` | source-verified |
| Real catalog counterparties for purchases | `catalog/data/products/manifest.json#supplier_policies:46-151` (`coop_standard`, `chemical_dealer`, `feed_mill`, `fuel_terminal`, `hatchery`, `breeding_stock`); product `supplier_id` binding in `catalog/products.ts:86,305,341` | source-verified |
| `neighbours.json` has no input_supplier row | `catalog/data/community/neighbours.json:1-88` (7 neighbours); expected — this entity is a reputation counterparty, not a neighbour | source-verified |
| `landlords.json` binds the lessor separately | `catalog/data/community/landlords.json:1-14` (`landlord-hansen`); resolved by `reputation.ts#landlordReputationKey:161-177`, not by the supplier key | source-verified |
| `recordCommunityReputation` uses `neighbour:<id>` | `engine/reputation.ts:444-458`; does not expose `input_supplier` — COUNTERPARTY does | source-verified |
| Exactly one `order_input` entry | `tools/registry/inputs.ts#inputsToolEntries:154-488` (order 51); siblings `cancel_input_order` :489-512 (51.2), `relicense_seed` :513-594 (51.15), `mix_tmr` :595-1182 (51.1) | source-verified |
| Provider-visible / schema / no placeholder | `tools/registry.ts#TOOL_REGISTRY:844`, `#providerVisibleTools:968-969`, `#exportToolSchemas:1157-1171`, `#availableToolsForState:1054-1088`; `inputs.ts#inputActionSchema:56-67` via `schemaWithExtraArgs` | source-verified |
| Read surfaces | `get_input_market` one entry `tools/registry/markets.ts:2020-2071` (order 74, phase `*`); `get_reputation` one entry `tools/registry/community.ts:419-488` (order 83, phase `*`) | source-verified |
| `get_reputation` list-all needs empty id | `tools/registry.ts#REQUIRED_TOOL_ARGS:598` + `withRequiredArgs:737-785`; `input-schema-fallbacks.ts#toolArgSchema:1852` types `id` as bare string → INS-03 | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `order_input` (`inputs` domain, action `order_input`, phase `M/A/E`) uses `inputActionSchema('order_input')` = `schemaWithExtraArgs(name, 'inputs', …)` over `READ_ONLY_IGNORED_ARG_KEYS`; handler reads `product`/`item`, `quantity`/`qty`, `supplier`/`supplier_id`, `variety*`, `deliveryDay`/`delivery_day`/`deliverDay`, `savedSeed`/`saved_seed`/`farmSaved`, `germTested`, `traitLicensed`, `germinationPct`, `vigor`, `purity`, `storageCondition`, `harvestYear`, `refugeAcres`/`refuge`, `refugeTotalAcres`/`totalAcres`, plus `supplierStockUnits`/`supplierStock`. `cancel_input_order` reads `orderId`/`order_id`/`order`. Neither declares a score/band/multiplier argument. `get_input_market` is a phase-`*` read; `get_reputation` requires one of `counterpartyId`/`counterparty_id`/`id`.
- **Registration and availability predicate.** Entries spread into `TOOL_REGISTRY` at `registry.ts:844`; `isAgentAdmitted` filters placeholders/aliases at `providerVisibleTools:968`; `availableToolsForState:1062-1078` applies phase, `available`, `prerequisite`, external-labor and livestock gates. `order_input` has no domain prerequisite or livestock gate and is admitted in morning/afternoon/evening; `get_input_market`/`get_reputation` are phase `*`.
- **Handler.** `inputs.ts:165-486` resolves catalog product and supplier (unknown → `UNKNOWN_ID`), builds optional variety/seed-lot/refuge data, runs the COD gate (`:376-394,419-428`) and calls `placeInputOrder` (`:395-418`).
- **Engine mutation.** `input-market.ts#placeInputOrder:596-1024`; standing state in `reputation.counterparties` via `reputation.ts#adjustReputation:196-249`.
- **Scheduler/Night caller.** `input-market.ts#deliverDueInputOrders:1050-1135`, called from `market-system.ts:987` inside a morning tick; `tick.ts#runTick:83-120` runs the ordered systems.
- **Persisted state and invariants.** `state/types.ts` reputation/state seams; `state/invariants-community.ts#assertReputation:200-232` bounds 0..100; `state/invariants-standing-reload.ts#assertStandingReloadRoundTrip:22-97`; `state/invariants.ts:156,195` and `tick.ts:109,117`.
- **Observation/alert.** `get_observation().reputation` rows at `observe-views.ts:5412-5426`; `get_input_market` quote at `markets.ts:2048-2071`; `get_reputation` at `community.ts:429-486`.
- **Ledger/NAV settlement.** Prepaid/cash posting at `input-market.ts:921-933`; NAV reads cash/ledger at `scoring.ts#computeNav:1032`; input-supplier score is *not* valued into NAV (only landlord standing at `scoring.ts:655-660`).
- **Exact source symbols.** All cited above; identity authority `engine/reputation.ts#COUNTERPARTY`, `#createReputationState`, `#inputSupplierReputationKey`.
- **Evidence class.** source-verified; runtime not re-probed.

## Assessment

- Exposed: **Pass** — one `order_input` entry, M/A/E, provider-visible, schema admits every handler spelling; no shadow/placeholder supplier registration.
- Caveat: INS-03 (Low) — the provider-facing `get_reputation` schema forces a counterparty id even though the handler can list all; the entity is still discoverable by id and via `get_observation().reputation`, so this does not fail the gate.
