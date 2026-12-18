# Verification — `input_supplier` counterparty

## Method and evidence labels

- **source-verified** — read directly in the current `/workspace/farmer-bench` checkout; caller chains followed from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatch validation/normalization → handler → engine mutation → tick/Night → observation → ledger/scoring → invariants. All current findings and stage results use this label.
- **historical** — content of the prior folder `prompt_results/entity-readiness/workers/input-supplier/`; used only to retain finding IDs and as a lead, never to establish current status.
- **committed-artifact** — no artifact was consulted or produced as evidence of current runtime behavior; dated artifacts would not prove today's source anyway.
- **runtime-probed** — none. No fixed-seed dispatcher probe was run (no operator authorization), no `bun test`, no full check chain, no live model provider.

Source-derived arithmetic used here: (a) `reputationServiceFeeMultiplier(50) = 1.0` and `(100) = 0.95`; (b) `inputAvailability` fill factor `0.8 + 0.2 * (score/100)` is 0.90 at 50 and 1.00 at 100; (c) `+2` credit on a ≥50,000c placement and flat `−1` dock on cancel nets `+1` per cycle. These prove an exploit/defect in source; they do **not** prove any dispatcher call succeeded at runtime.

## Persona record

| Field | Value |
|---|---|
| Seed | `farmbench-audit-input-supplier-01` (retained from prior folder; used as a label only — no runtime evidence) |
| Ruleset | `standard` |
| Opening scenario | `default home-place farm`, `engine/scenario.ts#buildStartingState`, named lessor `landlord-hansen` from `lease-shared.ts#NAMED_LANDLORD_ID` |
| Horizon | 365 crop-year days, 4 phases/day, 1,460 ticks (`core/calendar.ts` constants) |
| Stakeholder | `COUNTERPARTY.inputSupplier = 'input_supplier'`, a persisted reputation counterparty (not a person with a home life) |

## Symbol-resolution check (current tree)

| Prompt citation | Resolution | Evidence |
|---|---|---|
| `reputation.ts#COUNTERPARTY` | `inputSupplier: 'input_supplier'` at :39; `createReputationState` seeds all values at :517-526 | source-verified |
| `reputation.ts#DEFAULT_REPUTATION_SCORE` | 50 at :65; min 0 (:77), max 100 (:79) | source-verified |
| `reputation.ts#reputationBand` | :93-100 (trusted 85 / good 65 / neutral 35 / watch 15 / else blacklisted) | source-verified |
| `reputation.ts#reputationPriceMultiplier` | :103-106 (`0.95 + score/1000`) | source-verified |
| `reputation.ts#reputationTermsMultiplier` | :109-111 (`0.9 + score/500`) | source-verified |
| `reputation.ts#adjustReputation` | :196-249 (bounded, regulator one-hit marks, returns new state) | source-verified |
| `reputation.ts#recordCommunityReputation` | :444-458 (`neighbour:<id>`) | source-verified |
| `reputation.ts#landlordReputationKey` | :161-177 (lease → `landlordId`, NAV-less fallback) | source-verified |
| `reputation.ts#recordInputSupplierStanding` | :390-420 (per-id + legacy mirror) | source-verified |
| `reputation.ts#reputationServiceFeeMultiplier` | :119-121 (`2 − priceMultiplier`) | source-verified |
| `reputation.ts#regulatorStandingView` | :492-515 (no supplier analogue) | source-verified |
| `input-market.ts#inputAvailability` | :176-183; callers :693 and `market-input-quote.ts:148` pass `score/100` | source-verified |
| `input-market.ts#placeInputOrder` | :596-1024; standing read :686-690; price :798-803; credit :977-986 | source-verified |
| `input-market.ts#cancelInputOrder` | :396-511; flat `−1` dock :454-475 | source-verified |
| `input-market.ts#deliverDueInputOrders` | :1050-1135; called by `market-system.ts:987`, morning-gated | source-verified |
| `input-supplier-standing.ts#inputSupplierSettlementKey` | :9-11 (`input_supplier_settled:<orderId>`) | source-verified |
| `input-supplier-standing.ts#withSupplierSettlementStanding` | :19-49 (+2 / +1, once-keyed) | source-verified |
| `catalog/data/community/neighbours.json` | 7 neighbour rows; no `input_supplier` row (correct — input supplier is a reputation key, not a neighbour) | source-verified |
| `catalog/data/community/landlords.json` | `landlord-hansen`; resolves via `landlordReputationKey`, not the supplier key | source-verified |
| `observe.ts#buildObservation` | reputation rows :2861-2866 built at `observe-views.ts:5412-5426`; `regulatorStanding` only specific view (`observe-views.ts:6055`, `observe.ts:2867-2874`) | source-verified |
| `tick.ts#runTick` | :83-120; advances phase, runs systems in order, asserts invariants each tick | source-verified |
| `scoring.ts#scoreFarmRun` | :1291; `computeNav` :1032; input-supplier score is not valued (only landlord standing at :655-660) | source-verified |
| `state/invariants.ts#assertStateInvariants` | called at `tick.ts:117`; standing reload check at `invariants.ts:195`; bounds at `invariants-community.ts:200-232` | source-verified |
| `tools/registry.ts#TOOL_REGISTRY` | :844; `providerVisibleTools` :968; `availableToolsForState` :1054; `exportToolSchemas` :1157 | source-verified |
| `registry-types.ts#normalizeToolArgKeys` | :354 (id aliases only; never mints a score key) | source-verified |
| `inputs.ts#inputsToolEntries` | :154-1183; `order_input` :155-488, `cancel_input_order` :489-512, one entry each | source-verified |
| `market-input-quote.ts#inputMarketQuote` | :65-223; publishes `supplierStandingPriceMultiplier` :192 only | source-verified |

## Resolved since prior audit (not re-reported open)

| Prior item | Current confirmation | Class |
|---|---|---|
| Hard-coded full reputation in availability | `inputAvailability` consumes `supplierScore/100` at both call sites | source-verified |
| Quotes ignore service fee | `reputationServiceFeeMultiplier` applied in quote and order paths | source-verified |
| Storage-cost/efficacy authority rename | Exported in `sprayer-hygiene.ts` | source-verified |
| `regulatorStandingView` missing | Exported and wired into observation | source-verified |
| No single standing writer | `recordInputSupplierStanding` is the only writer of supplier keys | source-verified |

## Remaining-caveat re-verification (prompt line 87)

| ID | Re-verification result |
|---|---|
| NEW-01 (High) | **Still open.** `placeInputOrder:977-986` credits at placement; `cancelInputOrder:454-475` docks flat `−1`; ≥50,000c non-seed order nets `+1` with full cash refund. Rated High (economically exploitable) rather than the matching v6 audit's Low label, because repeated cycles reach score 100 and a 5% input-price discount plus full fill. |
| INS-01 (no supplier-specific standing view) | **Still open.** Only `regulatorStandingView` exists; `get_input_market` publishes the price multiplier without score/band/next tool. Medium. |
| INS-02 (dual-key write) | **Still open.** `recordInputSupplierStanding:413-419` writes `input_supplier:<id>` and legacy `input_supplier`; both are published by `reputationReport`/observation. No NAV double count, but misleading state disclosure. Medium. |
| INS-03 | **Re-derived, not closed.** The prompt does not define it and no current prior report carries that ID for this entity. The re-derived Low item is the `get_reputation` list-all branch requiring an undocumented empty-string id under `REQUIRED_TOOL_ARGS:598`. Reported transparently as INS-03 (re-derived); if the original INS-03 meant a different defect, this section records that the label was retained rather than silently dropped. |

## Explicitly not run

- `bun test`, any test harness, the full check chain, CI checks.
- Fixed-seed public-dispatcher probe (no operator authorization).
- Any live model provider / LLM API call.
- No source, test, catalog, config, or `lat.md/` file was modified; only the ten Markdown files in `prompt_results/entity-readiness/workers/input-supplier/` were written.
