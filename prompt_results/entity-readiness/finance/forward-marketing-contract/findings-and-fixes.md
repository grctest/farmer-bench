# Findings and fixes — forward marketing contract (re-derived from current source)

Severity rubric: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings below are **source-verified**. None was runtime-probed.

---

## FWD-2026-01 — Critical — excused contract statuses are rejected by the invariant hub

**Where.** `src/farmbench/tools/registry/advanced-systems.ts#cancelForwardContractTool` (writes `cancelledForwardTerms`) and `#claimForceMajeureTool` (writes `relievedForwardTerms`), both via `src/farmbench/engine/marketing-plan.ts#excusedContractTerms`; the terms are cast through `as unknown as (typeof contracts)[number]`. `src/farmbench/engine/info-state.ts#EXCUSED_CONTRACT_STATUSES` and `#isExcusedContractStatus` explicitly claim "The invariants hub uses this predicate", but `src/farmbench/engine/state/invariants.ts:1805` hardcodes `['open','pending_payment','settled','defaulted']`. `ForwardMarketingContractStatus` in `engine/markets.ts#ForwardMarketingContractStatus` also omits both statuses.

**Why.** `runner/dispatcher.ts:1618-1634` calls `assertStateInvariants(nextState)` after every mutation and converts a throw into `VALIDATION_ERROR / INVARIANT_VIOLATION`, leaving `session.run.state` unchanged. Therefore both advertised recovery tools — one of them published as `enablingTool` by `get_contract_terms` (`quotes.ts:771`) and `get_upcoming_obligations` — are dead through the public dispatcher. Their ledger postings are also discarded. This is a contradiction between two authorities plus an advertised-capability failure, and it blocks the documented force-majeure/cancel recovery loop.

**Exact fix.** In `state/invariants.ts`, replace the literal status whitelist at line 1805 with `[...FORWARD_CONTRACT_STATUSES, ...EXCUSED_CONTRACT_STATUSES]` (import both from `markets.ts` and `info-state.ts`), and add an excused-status branch requiring `deliveredQuantity === 0`, `shortfallQuantity === 0`, `settlementCents !== null` and `receivableCents === 0`. In `engine/markets.ts#ForwardMarketingContractStatus`, add `'relieved' | 'cancelled'` and delete the two `as unknown as` casts in `advanced-systems.ts` so the compiler enforces parity.

- **Positive regression:** an open HTA/forward is cancelled (or force-majeure-relieved) through the dispatcher; status persists as `cancelled`/`relieved`, the fee/relief ledger entry commits, and the next `runTick` invariant sweep passes.
- **Negative regression:** a contract carrying a status outside the union (`'forged'`) still throws `forward contract <id> is invalid` and the tool returns `INVARIANT_VIOLATION` with unchanged state/cash.

---

## FWD-2026-02 — High — caller-supplied `capacityBu` bypasses the published buyer-capacity gate

**Where.** `src/farmbench/tools/registry/markets.ts#sign_marketing_contract` reads `input['capacityBu'] ?? input['capacity']` (line 589) and forwards it to `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, whose only check is `input.quantity > input.capacityBu + 1e-9 → CAPACITY_EXCEEDED` (lines 448-471). The catalog already publishes `daily_capacity_units` per market channel (`catalog/schemas.ts:420`, `catalog/data/markets/markets.json`) and the co-op/logistics paths use it (`registry/community.ts:634`, `registry/logistics.ts#receivingCapacityBu`).

**Why.** The agent can set `capacityBu` to any positive number, so the capacity gate is caller-forged rather than state/catalog-derived; an oversized forward can be signed against a receiver that cannot take delivery. This is an economically exploitable, caller-controlled prerequisite.

**Exact fix.** In `registry/markets.ts#sign_marketing_contract`, derive `capacityBu` from the resolved `channel.daily_capacity_units` (falling back to the catalog receiving capacity already used by `logistics.ts#receivingCapacityBu`), never from `input`. Echo any caller `capacityBu`/`capacity` in `ignoredArgs` through the existing `ignoredContractArgs` merge (lines 635-657). Keep `signForwardContract`'s bound check as the engine authority.

- **Positive regression:** a contract whose quantity is within `channel.daily_capacity_units` signs with `capacityBu` reported from the catalog; `get_contract_terms` shows that capacity.
- **Negative regression:** a quantity above catalog capacity returns `CAPACITY_EXCEEDED` even when the caller supplies `capacityBu: 1e9`, and no contract or ledger row is appended.

---

## FWD-2026-03 — High — a seller shortfall writes the buyer-default marker, misattributing a 50% haircut and blacklist to the buyer

**Where.** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` adds `buyerDefaultKey(contract.id)` on any `shortfallQuantity > 0` (lines 1367-1377). The same function's deferred-payment branch (lines 876-884, 936-1038) reads that marker and applies `BUYER_DEFAULT_HAIRCUT_PCT = 0.5`, blacklists the buyer, docks `counterpartyStanding` by 25 and calls `recordDefaultReputation`. `lat.md/marketing-channels.md#Forward contracts and collections` states the opposite: seller shortfalls "do not blacklist the buyer or set a buyer-default marker".

**Why.** A partially delivered deferred-pay contract sets status `defaulted` with a positive `receivableCents` (lines 1462-1489); the payment branch does not filter on status, so at the payment day the seller's own shortfall is re-read as a buyer default and half the receivable is written off against the wrong party. Cash and standing move for the wrong reason, and `get_contract_terms`/`appeal_contract_default` then present a buyer default the buyer did not cause.

**Exact fix.** Introduce a distinct `sellerShortfallKey(contractId)` in `marketing-contracts.ts` and write that on the seller-shortfall path; reserve `buyerDefaultKey` for an actual buyer-nonpayment writer (or, since no such public writer exists today, leave it unwritten and keep the collection path gated on a real marker). In `settleDueForwardContracts`, change the deferred-payment branch to require `contract.status === 'pending_payment'` in addition to `receivableCents > 0`. Update the `CONTRACT_DEFAULT` notice to stop claiming buyer consequences for a seller shortfall.

- **Positive regression:** a deferred-pay contract that delivers 60% and falls short 40% pays its receivable at 100% at the payment day; the buyer is not blacklisted and `buyer_default:<id>` is absent.
- **Negative regression:** a state that explicitly carries `buyer_default:<id>` (injected by a test fixture or a future buyer-nonpayment tool) still takes the 50% haircut, issues `BUYER_DEFAULT`, and is appealable via `appeal_contract_default`.

---

## FWD-2026-04 — Medium — observation `contracts` slice reports elevator receipts as contract settlement receipts

**Where.** `src/farmbench/engine/observe-views.ts:1922-1938` computes `settlementReceiptsCents` from `state.elevator?.settlements`, and sets `enablingTool: 'get_market_standing'`. The corresponding public shape `src/farmbench/engine/observe.ts:2460-2470` declares no open positions, terms, next delivery/payment date or collateral status. The dedicated tools `quotes.ts#getContractTerms` and `#getContractSettlement` do expose those fields but are not what `buildObservation` publishes.

**Why.** An agent reading `Observation.contracts` sees elevator ticket revenue labeled as forward-contract settlement receipts, and is pointed at `get_market_standing` rather than the contract tools. The next delivery/payment is only visible in the generic `namedDeadlines` wall, and lien status is absent from the slice. This is materially misleading observation (stage 7).

**Exact fix.** In `observe-views.ts#buildSalesObservationSlices`, sum `state.market?.contracts[].settlementCents` (or the persisted `receipt.netCents`) for `settlementReceiptsCents`, add a bounded `positions` array with `id`, `cropId`, `status`, `priceCentsPerUnit`, `deliveryYearIndex`/`deliveryDay`, `paymentDay`, `receivableCents` and `lienSaleStatusForLot` for held lots, and set `enablingTool: 'get_contract_terms'`. Extend `Observation.contracts` in `engine/observe.ts` accordingly; keep `blacklistedBuyers`/`appealEvidenceReady` as-is.

- **Positive regression:** settling one forward for 90,000c increments `Observation.contracts.settlementReceiptsCents` by 90,000 and lists the position with its next deadline.
- **Negative regression:** settling an elevator ticket with no forward contract leaves `contracts.settlementReceiptsCents` unchanged (and the slice absent).

---

## FWD-2026-05 — Medium — one shortfall applies two standing/reputation hits across the two blended inputs

**Where.** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`: `counterpartyStanding[buyer] -= forwardDefaultOutcome.standingHit` (25) at lines 1386-1406, then `recordDefaultReputation(next, buyer, defaultOutcome.netLossCents)` at 1407-1411 (a further −25 or −30 per `reputation.ts#recordDefaultReputation`). `buyer-standing.ts#getBuyerStanding` averages `reputationScore` and `deliveryStanding` (lines 172-177), so both hits feed the same effective price/terms multiplier. The same double application occurs on the buyer-default branch (lines 968-1037).

**Why.** A single default event charges two near-identical standing penalties to the two inputs that are blended into one buyer score; the reason string `'forward contract defaulted'` names no buyer and no split. It is a partial mechanic/material over-penalty rather than a missing gate.

**Exact fix.** Choose one authority: either keep only `recordDefaultReputation` and treat `counterpartyStanding` as a delivery-only record written by `delivery_miss` paths, or keep the delivery-standing decrement and have `recordDefaultReputation` record the `defaults` counter without another score hit for the same event key. Include the buyer id in the reason string and publish the effective delta in the notice data.

- **Positive regression:** one seller shortfall lowers `getBuyerStanding(buyer).score` by exactly the published single-event delta, and `reputation.defaults` increments once.
- **Negative regression:** a full delivery changes neither `counterpartyStanding` nor `reputationScore` for that buyer.

---

## FWD-2026-06 — Medium — `contract_buyback_lien` is an orphan scheduled item but the notice claims sales are liened

**Where.** `src/farmbench/engine/marketing-contracts.ts:1412-1427` creates a scheduled item of kind `contract_buyback_lien` (`LIEN-<contractId>`), and the `CONTRACT_DEFAULT` notice at 1434-1448 says "`${contract.cropId} sales liened (${lienId})`". The only other references are the cleanup at lines 841-862. No sale gate or payable reader consumes it: `finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` (line 52) excludes it and `lender.ts#lienSaleGuard` reads `programsState.applications` pledge markers, not `scheduled`. The penalty itself is already posted via `payOrAccrue` (lines 1348-1366); the item is removed on the next `settleDueForwardContracts` call because the contract is no longer `open`.

**Why.** The notice advertises an enforcement mechanism that does not exist; the item never appears in the payable wall, never blocks a sale, and never settles. A second, misleading liability record is carried for a short time.

**Exact fix.** Either delete the `contract_buyback_lien` item and change the notice to "buyback posted to payable `BUYBACK-<id>` via `payOrAccrue`", or make `lienSaleGuard`/`lienSaleStatusForLot` consult `scheduled` items of this kind when deciding `saleBlocked` and add the kind to `PAYABLE_SCHEDULED_KINDS` with a matching Night sweep, so the notice is true.

- **Positive regression:** a shortfall posts the penalty once through `payOrAccrue`, and the notice names the real enforcement (`accounts_payable` obligation) with an actionable enabling tool.
- **Negative regression:** no scheduled item of kind `contract_buyback_lien` survives a settlement tick, and no sale is blocked by a non-pledged lot.

---

## FWD-2026-07 — Low — schema drift on `roll_forward_contract` and `price_hta`

**Where.** `src/farmbench/tools/input-schema-fallbacks.ts:145` advertises `roll_forward_contract: ['positionId','position','side']` (option-style keys), while `tools/registry/advanced-systems.ts#rollForwardContractTool` reads only `stringArg(input, 'contractId')` (line 1439). `price_hta` (`registry/markets.ts:691`) also accepts `contract` via `stringArgAny(input,'contractId','contract')`, but `input-schema-fallbacks.json` for `price_hta` records only `contractId`/`contract_id`.

**Why.** Provider-visible schemas advertise keys the handlers ignore and omit a handler alias; in default strict-schema mode those keys are provisionally admitted but produce no effect, and a provider sending `contract` to `price_hta` is rejected before the handler runs.

**Exact fix.** Replace the `roll_forward_contract` entry with `['contractId','contract_id']` and add `'contract'` to the `price_hta` entry in `input-schema-fallbacks.ts`/JSON, regenerating `exportToolSchemas`; keep `contractId` canonical via `TOOL_ARG_ALIASES`/`normalizeToolArgKeys`.

- **Positive regression:** a native `roll_forward_contract` call with `contract_id` and a `price_hta` call with `contract` both reach their handlers and succeed.
- **Negative regression:** `roll_forward_contract` with only `side`/`positionId` is rejected with a named path rather than silently no-oping.

---

## FWD-2026-08 — Low — prompt citation drift: `contractSettlementCents` is specialty-only, not forward delivery

**Where.** `src/farmbench/engine/market-sale-paths.ts:342-343` re-exports `contractSettlementCents` from `specialty-contracts.ts` and `CONTRACT_FALLBACK_FACTOR` from `timing-curves.ts` with a comment that observation cites this path as the settlement authority. The only caller of `contractSettlementCents` is `tools/registry/markets-specialty.ts:1343`; forward delivery in `marketing-contracts.ts#settleDueForwardContracts` prices with `qualityAdjustedPriceCents` + `sellSpotLot` (lines 1275-1304) and shortfall with `payOrAccrue`.

**Why.** Informational only: the cited symbol resolves but does not drive the instrument. Treating it as the forward-settlement authority would mislead a future fix. (This is the prompt's FWD-04 caveat, confirmed against current source.)

**Exact fix.** Either route forward delivery through `contractSettlementCents` (with the state-derived price and a bounded discount) so the citation becomes true, or update the prompt/doc citation to name `marketing-contracts.ts#settleDueForwardContracts` and `market-sale-paths.ts#qualityAdjustedPriceCents` as the forward settlement authorities and mark `contractSettlementCents` specialty-only.

- **Positive regression:** the audited forward settlement citation names a function with a live forward caller.
- **Negative regression:** a caller-supplied discount to `contractSettlementCents` remains clamped by `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` and the forward path never consumes it.

---

## Resolved since prior audit (do not re-report as open)

All entries below were checked against current source and are **resolved or not reproduced**. They are recorded here so the re-run does not re-report them.

| Prior ID | Prior claim | Current source status |
|---|---|---|
| FWD-01 | `get_contract_terms` prices every row off the corn quote | **Resolved.** `tools/registry/quotes.ts#getContractTerms` computes `spotForCrop(contract.cropId)` → `engine/markets.ts#marketPrice` → `marketCrop(cropId)`; each row uses its own contract crop. No corn hardcode. |
| FWD-02 | force-majeure readout is caller-labelled | **Resolved.** `quotes.ts#getContractTerms` builds `forceMajeureClaimStatus` from `state.forceMajeure`, persisted `safety_inspection_done:*` applications/notices and weather ticks; `advanced-systems.ts#claimForceMajeureTool` echoes caller booleans in `ignoredArgs`. |
| FWD-03 | next-year delivery missing from the deadline wall | **Resolved.** `engine/observe-alerts.ts#namedDeadlines` includes every `open`/`pending_payment` contract regardless of due year, and `#daysUntilYearDay` uses `(dueYearIndex-yearIndex)*365 + dueDay - day`. |
| FWD-04 | prompt settlement-symbol attribution stale | **Partially resolved.** The re-export at `market-sale-paths.ts:342-343` now exists; the symbol is specialty-only, retained as FWD-2026-08 (informational). |
| FWD-A | orphan `contract_buyback_lien` | Still present — re-issued as FWD-2026-06. |
| FWD-B | shortfall hits standing twice | Still present — re-issued as FWD-2026-05. |
| FWD-C | count-based forward ids | Still present — re-issued as FWD-2026-09 below (Low). |
| FWD-D | buyback penalty has no cash gate | **Resolved.** `#settleDueForwardContracts` uses `engine/ledger.ts#payOrAccrue`, so cash covers what it can and the remainder becomes an `accounts_payable` obligation. |

## FWD-2026-09 — Low — count-based forward ids remain fragile to pruning

**Where.** `src/farmbench/engine/marketing-contracts.ts#signForwardContract` line 657: `FWD-${yearIndex}-${day}-${String((market.contracts?.length ?? 0)+1).padStart(4,'0')}`. (Prior report FWD-C.)

**Why.** Unique today only because settled/defaulted contracts are retained in `market.contracts`; any future pruning or cross-year cleanup could collide on the same day/count. Low because no current path removes contracts.

**Exact fix.** Persist a high-water sequence (e.g. `market.contractSequence` or a `programsState.funds` marker `fwd_seq:<year>:<day>`) and increment it on every successful signing; reject a duplicate id before posting.

- **Positive regression:** sign → settle → sign on the same day yields two distinct ids.
- **Negative regression:** a forged duplicate id is refused with `VALIDATION_ERROR` and no second ledger row.
