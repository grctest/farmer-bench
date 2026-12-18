# Findings and fixes — `input_supplier` counterparty

All findings below are **source-verified** in the current checkout. No runtime probe was performed. Severity uses the prompt's scale: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Severity summary

| ID | Severity | Status | One-line |
|---|---|---|---|
| NEW-01 | **High** | Open (re-verified) | Place-then-cancel mints input-supplier standing: +2 credited at placement, −1 flat on cancel |
| INS-01 | Medium | Open (re-verified) | No supplier-specific standing view; price multiplier published without score/band/next tool |
| INS-02 | Medium | Open (re-verified) | Single write mirrors one order's delta into two reputation keys; graph shows one supplier twice |
| INS-03 | Low | Open (re-derived) | `get_reputation` full-graph branch reachable only via undocumented empty-string id |

---

## NEW-01 — High — Place-then-cancel mints input-supplier standing

**Where (exact symbols).**
- `src/farmbench/engine/input-market.ts#placeInputOrder` lines 977-986: `withSupplierSettlementStanding(resultState, orderId, costCents, supplier.id)` is called at **placement** for `OK`/`PARTIAL_FILL`, before any delivery.
- `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding` lines 19-49: `delta = costCents >= 50_000 ? 2 : 1`; writes marker `input_supplier_settled:<orderId>` (`#inputSupplierSettlementKey`, line 9) and calls `recordInputSupplierStanding`.
- `src/farmbench/engine/input-market.ts#cancelInputOrder` lines 454-475: `docked = applications.includes(marker) ? 0 : -1` — a flat `−1` regardless of the credited magnitude.
- `src/farmbench/engine/input-market.ts#deliverDueInputOrders` lines 1050-1135: the real delivery path never touches standing.
- `src/farmbench/engine/reputation.ts#recordInputSupplierStanding` lines 390-420; `#reputationServiceFeeMultiplier` lines 119-121; `#inputAvailability` counterpart at `input-market.ts:176-183`.

**Why it is High.** A non-seed order of ≥50,000 cents (e.g. bulk fertilizer) refunds in full on cancel (`cancelInputOrder` lines 420-453, `feeCents = 0` for non-seed), so the place-then-cancel cycle is cash-neutral but nets `+2 − 1 = +1` standing. Repeated cycles can drive the persisted score from the neutral 50 to 100 with no input ever delivered, and `reputationServiceFeeMultiplier` then lowers the farm's input price from 1.0 to 0.95 (5%) while `inputAvailability` raises the fill factor from 0.90 to 1.00. That is an economically exploitable, non-destructive-to-ledger path that violates the documented "credited once per settled order and docked once on cancellation" rule (`lat.md/community-welfare.md#Counterparty reputation` line 45) and the strategy intent "standing derived from persisted settlement history, not a caller claim" (`prompts/scenario-prompts/119-supplier-standing-shock-hedger-farmer.md:42`). Ledger/cash remain balanced, so this is state/economics corruption rather than money minting.

**Exact fix.** Make the reversal magnitude equal the credited magnitude, or move the credit to real delivery:
1. In `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding`, persist the credited delta with the marker (e.g. `programsState.funds[inputSupplierSettlementKey(orderId)] = delta`), and in `src/farmbench/engine/input-market.ts#cancelInputOrder` read that stored value and apply `recordInputSupplierStanding(state, -storedDelta, 'input order cancelled: <id>', supplierId)` under the existing `input_supplier_cancelled:<orderId>` once-key. Delete the literal `-1`.
2. Alternatively (cleaner semantics), remove the `withSupplierSettlementStanding` call from `placeInputOrder:977-986` and invoke it from `deliverDueInputOrders` at the point the inventory lot is committed, keyed on `inputSupplierSettlementKey(orderId)` so a re-run cannot double-credit; then a pre-delivery cancellation earns nothing.
3. Update `lat.md/community-welfare.md#Counterparty reputation` line 45 so the wording matches whichever policy is chosen. (Documentation change is proposed only; not made during this audit.)

**Positive regression scenario.** Place a 60,000c fertilizer order, observe `+2`, cancel it, and observe the score return exactly to its pre-order value; replay cancel → `UNKNOWN_ORDER` with no second dock. Separately: place a 60,000c order, let the morning delivery tick commit the lot, then re-run that tick → exactly one `+2` credit and one `input_supplier_settled:` marker.

**Negative regression scenario.** Without the fix: place 60,000c → cancel → score is baseline `+1`; do this 25 times → score reaches 100 and a subsequent quote is 5% cheaper with full fill, despite zero delivered units. After the fix, an order cancelled before delivery leaves the score at baseline and no `input_supplier_settled:` marker remains active for a later delivery.

---

## INS-01 — Medium — No supplier-specific standing view

**Where (exact symbols).**
- `src/farmbench/engine/reputation.ts#regulatorStandingView` lines 492-515 is the only counterparty-specific standing view; no `inputSupplierStandingView` exists (grep of `reputation.ts`, `observe.ts`, `observe-views.ts` finds none).
- `src/farmbench/engine/observe-views.ts` line 6055 publishes only `regulatorStanding`; `src/farmbench/engine/observe.ts` `Observation` field list at lines 2861-2874 has `reputation` (generic `{counterpartyId, score, band}`) and `regulatorStanding` but no supplier block.
- `src/farmbench/tools/registry/markets.ts#get_input_market` (lines 2020-2071) description promises "supplier standing", but `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` returns only `supplierStandingPriceMultiplier` (line 192) — not the score, band, or next enabling tool.
- `src/farmbench/tools/registry/community.ts#get_reputation` (lines 429-486) returns score + band for a named `input_supplier` key but no price/terms/service multiplier and no enabling tool.

**Why Medium.** The agent can see a score and a band (generic observation/`get_reputation`), so standing is not fully hidden; but the single most useful seam — which supplier, what band, what price multiplier is actually being charged, and what tool to call next — is split across two reads and never assembled, while the regulator has a purpose-built view. This is material agent friction rather than a dead capability.

**Exact fix.** Add `inputSupplierStandingView(state, supplierId?)` in `src/farmbench/engine/reputation.ts` next to `regulatorStandingView`, returning `{ id: inputSupplierReputationKey(supplierId), score, band: reputationBand(score), priceMultiplier, termsMultiplier, serviceFeeMultiplier: reputationServiceFeeMultiplier(score), lastReason, nextEnablingTool: 'order_input' }` using `getInputSupplierReputationScore`. Wire it into `src/farmbench/engine/observe-views.ts` tail beside `regulatorStanding` (line 6055) as `inputSupplierStanding`, add the matching optional field to `Observation` in `src/farmbench/engine/observe.ts` (~2867), and add `supplierStandingScore` / `supplierStandingBand` to the `inputMarketQuote` return object in `src/farmbench/tools/registry/market-input-quote.ts` (~192).

**Positive regression scenario.** After one settled `chemical_dealer` order, `get_input_market` shows that supplier's score 51 / band `neutral` / service multiplier 0.999 / `enablingTool: 'order_input'`, and `get_reputation('input_supplier:chemical_dealer')` reports the same score and band.

**Negative regression scenario.** On a fresh opening with no orders, the view reports score 50 / band `neutral` / multiplier 1.0 and no notice; a caller-supplied `supplierStandingScore` argument to `get_input_market` is ignored (already echoed through `ignoredMarketReadArgs`, `markets.ts:2033`) and never changes the published score.

---

## INS-02 — Medium — Dual-key write shows one supplier's activity twice

**Where (exact symbols).**
- `src/farmbench/engine/reputation.ts#recordInputSupplierStanding` lines 390-420: when `supplierId` is supplied it seeds `input_supplier:<id>` from the legacy `input_supplier` baseline, then calls `adjustReputation` **twice** — once for the per-id key and once for `COUNTERPARTY.inputSupplier` (lines 413-419).
- `src/farmbench/engine/reputation.ts#getInputSupplierReputationScore` lines 372-381 reads the per-id key when present and falls back to the legacy key only when it is absent.
- `src/farmbench/engine/reputation.ts#reputationReport` lines 460-490 and `src/farmbench/engine/observe-views.ts` lines 5412-5426 publish **every** reputation key, so both `input_supplier` and `input_supplier:<id>` appear as separate rows after an order.
- `src/farmbench/engine/scenario.ts#buildStartingState` line 811-815 seeds only the legacy `input_supplier` key; catalog supplier ids are `coop_standard`, `chemical_dealer`, `feed_mill`, `fuel_terminal`, `hatchery`, `breeding_stock` (`catalog/data/products/manifest.json:46-151`).

**Why Medium.** No current *economic* consumer sums both keys — price and availability both resolve through `getInputSupplierReputationScore` (one key), and `scoring.ts` values only landlord standing, not input-supplier standing — so there is no NAV double count. But a single settled order moves two persisted rows, `get_reputation`/`get_observation` disclose both, and the legacy row becomes a cross-supplier aggregate (every supplier's orders mirror into it). A fresh per-id key also inherits the global legacy baseline on its first order. This is hidden state and materially misleading disclosure, not money minting.

**Exact fix.** Pick one authority: in `recordInputSupplierStanding` (lines 396-419), when a per-id key is used, write only that key and stop the second `adjustReputation(..., COUNTERPARTY.inputSupplier, ...)` call; keep the existing per-id → legacy fallback in `getInputSupplierReputationScore` (372-381) for states seeded before the change, and keep `createReputationState`'s legacy key as a backward-compatible alias. If the aggregate is actually intended, rename it `input_supplier:all`, document it as an aggregate in `lat.md/community-welfare.md#Counterparty reputation`, and exclude it from the per-supplier rows in `reputationReport`/observation. Update the doc line 45 claim that `recordInputSupplierStanding` is a "single writer credited once per settled order" so it names the per-id key explicitly.

**Positive regression scenario.** One order from `chemical_dealer` moves exactly one reputation row (`input_supplier:chemical_dealer`); `get_input_market` quote for chemical products and `get_reputation('input_supplier:chemical_dealer')` agree on the new score.

**Negative regression scenario.** An order from `feed_mill` does not change `input_supplier:chemical_dealer`; a call with no supplier id still reads/updates the seeded legacy `input_supplier` record without throwing. Replaying the same `order_input` arguments is still idempotent at the `input_supplier_settled:` marker.

---

## INS-03 — Low — `get_reputation` full-graph branch needs an undocumented empty id

**Where (exact symbols).**
- `src/farmbench/tools/registry/community.ts#get_reputation` handler lines 429-486 supports a full-graph branch when `counterpartyId.length === 0` (lines 477-485).
- `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` entry `get_reputation: [['counterpartyId', 'counterparty_id', 'id']]` at line 598, applied by `withRequiredArgs` (lines 737-785) as an AJV `anyOf required` clause.
- `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` line 1852 types `id` as a bare `{type:'string'}` (no `minLength`), so `id: ''` satisfies the required clause; the provider schema and tool description (`community.ts:427-428`) never disclose this list-all sentinel.

**Why Low.** The full graph is technically reachable with `id: ''`, so this is not a dead capability; but a schema-conformant agent is told it "returns the per-counterparty reputation graph" while being forced to name a id, and nothing tells it the empty-string trick. It is localized provider-schema/documentation drift around discovering `input_supplier` in the list view. Discovery still works via `get_reputation('input_supplier')` and `get_observation().reputation`, so severity is Low.

**Exact fix.** In `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (line 598), remove `get_reputation` from the required table (the handler already returns a neutral single record for an unknown id), or add an explicit `all` boolean alternative and document it in the `get_reputation` description at `community.ts:427-428`. Keep `counterpartyId` optional in `TOOL_ARG_KEYS_BY_NAME` so the single-id branch remains available.

**Positive regression scenario.** `get_reputation({})` returns the full counterparties report including `input_supplier` and any `input_supplier:<id>` rows, with `community` and `buyerStaff` fields as today.

**Negative regression scenario.** `get_reputation({counterpartyId:'input_supplier'})` still returns exactly one record with `band: reputationBand(score)`; an unknown id returns a neutral 50/`neutral` record rather than throwing.

---

## Resolved since prior audit / not re-reported open

| Historical lead | Current source | Class |
|---|---|---|
| `inputAvailability` hard-coded full reputation | `input-market.ts:176-183` uses `0.8 + 0.2 * reputation`; both callers pass `supplierScore/100` (`input-market.ts:686-694`, `market-input-quote.ts:76-81,143-149`) | source-verified — resolved |
| Quotes ignore standing | `market-input-quote.ts:80-81,130-133` applies `reputationServiceFeeMultiplier`; order path at `input-market.ts:798-803` | source-verified — resolved |
| Storage constants renamed | `sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `#STORAGE_EFFICACY_HALF_LIFE_DAYS` exported | source-verified — resolved |
| `regulatorStandingView` missing | `reputation.ts:492-515` exported and wired at `observe-views.ts:6055` | source-verified — resolved |
| `recordInputSupplierStanding` not single writer | `reputation.ts:390-420` is the only writer of supplier keys (other call sites: `input-supplier-standing.ts:29`, `input-market.ts:462`) | source-verified — resolved |
| No supplier standing credit at all | `input-supplier-standing.ts#withSupplierSettlementStanding` writes `input_supplier_settled:<orderId>` once and applies +2/+1 | source-verified — resolved (but see NEW-01 for the reversal defect) |
