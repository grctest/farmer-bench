# Stage 5 — Observable and recoverable

**Gate.** Observations, status tools, alerts, deadlines and opportunities disclose standing band, distance/bearing where relevant and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

**Stage result: Partial** — rejection codes and alerts are good; the standing view is split (INS-01) and the list-all read path is awkward (INS-03).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `get_input_market` discloses supplier price effect | `markets.ts:2027-2028` description; `market-input-quote.ts:180-222` returns `supplierStandingPriceMultiplier`, `basePriceProvenance`, `shockIds`, `available`, ETA, `ignoredArgs` note | source-verified |
| `get_reputation` discloses score and band | `community.ts:437-475`, returns `band: reputationBand(record.score)` for `input_supplier` / `input_supplier:<id>` | source-verified |
| `get_observation` discloses all reputation rows | `observe.ts#Observation.reputation:2861-2866`; built at `observe-views.ts:5412-5426` | source-verified |
| No supplier-scoped view with multiplier + next tool | only `regulatorStandingView` (`reputation.ts:492-515`, `observe-views.ts:6055`) → INS-01 | source-verified |
| Distance/bearing relevance | Input supplier has no spatial flags; neighbour flags live in `neighbours.json` and `community.ts#driftComplaintRisk` / `water-rights.ts#fieldWaterSetbackCheck`; not applicable to this counterparty | source-verified |
| Specific rejection codes | `UNKNOWN_ID`, `VALIDATION_ERROR`, `STOCK_OUT`, `INSUFFICIENT_FUNDS`, `COD_REQUIRED`, `REFUGE_REQUIRED`, `REFUGE_SHORTFALL`, `PARTIAL_FILL`, `UNKNOWN_ORDER` (`inputs.ts:176-186,310-325,419-428`; `input-market.ts:617-622,695-703,716-726,840-849,884-890,405-418`) | source-verified |
| Non-destructive refusals | Every early return is `{state, code, data}` with unchanged state | source-verified |
| Recovery / enabling tools | `INSUFFICIENT_INVENTORY` → `order_input` (`input-market.ts:1468`); `REFUGE_SHORTFALL` → `order_input` (`input-market.ts:1329`); `SEED_INVENTORY_SHORTAGE` alerts with `enablingTool` (`input-market.ts:1550-1560`); `NO_CAPABLE_EQUIPMENT` → repair/buy tool (`inputs.ts:805-816`) | source-verified |
| Standing-change alert | none specific to a band crossing; standing change is visible only in `reputation.lastReason` / `supplierStandingDelta` | source-verified |
| `get_reputation` list-all awkwardness | branch at `community.ts:477-485` requires empty id under required-alternative schema → INS-03 | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `get_input_market` (phase `*`, ignored read filters echoed via `markets.ts:2033`), `get_reputation` (phase `*`, required `counterpartyId`/`counterparty_id`/`id`), `get_observation` (phase `*`). `order_input`/`cancel_input_order` results carry result codes and `data` fields.
- **Registration and availability predicate.** `community.ts#communityToolEntries:419-488`, `markets.ts#marketsToolEntries` entry at 2020-2071, `observe.ts#observeToolEntries` per `lat.md/tool-catalog.md:13-15`; all reachable in every phase.
- **Handler.** `get_reputation` single-id branch `:437-475` and list branch `:477-485`; `get_input_market` `:2029-2071` maps catalog products through `inputMarketQuote`.
- **Engine mutation.** None in read tools; input orders/cancellation mutate only through their own handlers as traced in stage 3.
- **Scheduler/Night caller.** Alerts are persisted in `state.notices` and read by observation/notice tools; no extra Night standing notice is emitted for supplier band changes.
- **Persisted state and invariants.** `state.notices`, `state.reputation`, `programsState.applications` markers; `enabling-tool-integrity.ts#validateRegisteredToolReference` checks notice/alert tool references against provider-visible names (per `lat.md/scoring.md:87`).
- **Observation/alert.** `get_observation().reputation`, `get_reputation`, `get_input_market`, `get_notices`; shortage/ETA/cancel notices listed above.
- **Ledger/NAV settlement.** Read tools post nothing; quote projection is pure (`market-input-quote.ts:65-223` mutates nothing).
- **Exact source symbols.** `tools/registry/community.ts#get_reputation`, `#communityToolEntries`, `tools/registry/markets.ts#get_input_market`, `tools/registry/market-input-quote.ts#inputMarketQuote`, `engine/observe.ts#Observation`, `engine/observe-views.ts` reputation tail, `engine/reputation.ts#regulatorStandingView`, `engine/input-market.ts#inputMarketObservation`.
- **Evidence class.** source-verified; runtime not re-probed.

## Assessment

- Observable: **Partial** — score and band are published, but the supplier-specific multiplier/band/next-tool view is missing (INS-01, Medium) and the full-graph read requires an undocumented empty id (INS-03, Low). No spatial disclosure is required for this counterparty.
- Recoverable: **Pass** — refusals are specific, leave state untouched, and name an enabling tool where recovery exists; cancel is idempotent by marker.
