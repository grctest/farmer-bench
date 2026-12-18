# Findings and fixes — seed-supply and refuge farmer (v6 re-audit)

All findings are **source-verified** against current `src/farmbench` and the focused `lat.md/` docs, plus root `README.md`/`CHANGELOG.md`. No runtime probe and no test run. Severity rubric: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Counts: **Critical 0, High 1, Medium 5, Low 1.**

Reserved IDs from the prior audit (do not reuse): SS-01, SS-04 (resolved), M-64-1 (resolved). Open IDs carried forward: M-64-2, M-64-3.

---

## SS-05 — High — Seed has no live supplier shock/strike/rationing path

**Finding (source-verified).** The supply-shock system is correctly assembled (`systems.ts#catalogSystemOptions:75-113`, `shocksEnabled = true`, called from `dispatcher.ts:437` and `facade.ts:305`), and the generic helpers are real (`supply-shocks.ts#supplyShockPriceMultiplier`, `#supplyShockRationingPct`, `#rationedSupplyQuantity`, `#revalidateSupplyShockExposure`). But for seed:
- `catalog/data/supply-shocks/shocks.json` defines six shocks for categories fuel, fertilizer, parts, grid, bridge, broadband — none has `category: 'seed'` or `affected_product_categories` containing `seed`.
- All 19 seed products in `catalog/data/products/seed.json` use `supplier_id: 'coop_standard'` (plus `price_index: null`); `coop_standard` in `manifest.json` has `strike_exposure: null` and `price_shock_events: null` (only `feed_mill` has strike exposure, only `fuel_terminal` price-shock events).
- Consequently the seeded draw branches in `input-market.ts#placeInputOrder:707-727` (strike) and `:780-797` (price shock) never fire for seed, and `supplyShockPriceMultiplier`/`supplyShockRationingPct`/`supplyShockSubstitutes` return 1 / 100 / [] for seed. `market-input-quote.ts#inputMarketQuote:82-157` mirrors this, so the read path always shows `strikeExpected:false`, `priceShockApplied:false`, `rationingPct:100`, `substitutes:[]`.

**Impact (High).** The persona's whole edge — rerouting around supplier shocks and strikes — is dead for the seed SKU it buys. The docs advertise shocks reaching quotes and orders (`lat.md/events-markets.md:45`, `lat.md/marketing-channels.md:85-93`), and the run configuration enables them, but a seed buyer never experiences a supply disturbance except the standing fill (SS-08).

**Exact fix.**
1. `src/farmbench/catalog/data/supply-shocks/shocks.json`: add a definition with `category: 'seed'` (or `affected_product_categories: ['seed']`), `annual_probability` in the published 0.02–0.12 band (`lat.md/validity-evidence.md:65`), a `price_multiplier > 1`, `rationing_pct < 100`, and a `substitutes` list naming an alternate seed SKU/supplier.
2. `src/farmbench/catalog/data/products/manifest.json`: add a second seed-capable supplier policy with `strike_exposure: true` and/or `price_shock_events: true`, so `placeInputOrder` can strike a seed order and the agent can reroute to `coop_standard` (alternate-supplier behavior); point at least one seed product's `supplier_id` at it.
3. No engine change is required — `catalogSystemOptions` already supplies the system and `placeInputOrder` already consumes the flags. Keep the seeded draw keys (`supplier_strike:...`, `supplier_price_shock:...`) unchanged so quote and order agree.

**Positive regression scenario.** With the seed shock active on the seeded day, `get_input_market` shows `shockIds` containing the new id, `priceMultiplier > 1` and `rationingPct < 100`; a seed `order_input` returns `PARTIAL_FILL` with `rationingPct < 100`, `substituteUsed: true`, an `INPUT_ETA_REVISED` notice naming the shock, and a rerouted order to the alternate supplier fills.
**Negative regression scenario.** With no seed shock active and a non-exposed supplier, the seed quote remains `priceMultiplier: 1`, `rationingPct: 100`, `strikeExpected: false`, `priceShockApplied: false`; a fuel/fertilizer shock never changes a seed quote or fill; a struck order posts no cash and creates no scheduled row.

---

## M-64-2 — Medium — `programmeRequiresRefuge` can never activate; order-time refuge gate inert (still open)

**Finding (source-verified).** `input-market.ts#programmeRequiresRefuge:1162-1164` tests `/refuge/i` over each document string. It is called from `#refugeRequirementForSeedProduct:1167-1206` on `contract.documents` and `SPECIALTY_PROGRAMME_TERMS[terms].documents`. Current `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:667-1029`) has no `documents` entry containing "refuge" (all are ids such as `approved_seed_sku`, `isolation_record`, `cleanout_log`, `off_type_sample`, `malting_spec`, `oil_spec`, `grade_certificate`, `cool_holding_log`, `variety_record`, `delivery_slot`). `sign_specialty_contract` (`markets-specialty.ts:504`) initialises `documents: []`, and `file_specialty_document` (`:579-601`) only accepts a document when `terms.documents.includes(document)`. Therefore no signed contract can ever carry a "refuge" document. `#refugeRequirementForSeedProduct` always returns `undefined`, and `#refugeOrderGate:1264-1267` always returns `{code:'OK', data:{productId, required:false}}`. The `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` rejections (`tool-codes.ts:373-374, 798`) are unreachable.

**Impact (Medium).** The advertised order-time refuge gate (`lat.md/tools.md:53`, `lat.md/marketing-channels.md:123-125`) is dead. Caller-supplied `refugeAcres` are still band-checked and persisted on the seed lot's `specialtyIdentity`, but they cannot gate an order; a `SEED_REFUGE_SHORTFALL` notice may still appear from the non-strict `seedOrderRefugeCheck` (`placeInputOrder:934-966`), which is advisory.

**Exact fix.**
1. `src/farmbench/engine/specialty-contracts.ts`: add `refuge_record` to the `documents` array of at least one programme (e.g. `ip_corn`, lines 671-676) and add a `refugeRequired?: boolean` field to `SpecialtyProgrammeTerms`, set `true` there.
2. `src/farmbench/engine/input-market.ts#programmeRequiresRefuge` (`:1162-1164`): change to `documents.some(d => /refuge/i.test(d)) || terms?.refugeRequired === true` (i.e. key on the explicit flag, not only a doc-id substring), threading the `terms` object from `refugeRequirementForSeedProduct`.
3. `src/farmbench/tools/registry/markets-specialty.ts#file_specialty_document` (`:579-612`): ensure `refuge_record` is in the accepted list so an agent can actually file it; keep `REFUGE_REQUIRED_PCT`/`REQUIRED_REFUGE_PCT` as the single 20% authority (`input-market.ts:1158`, `specialty-contracts.ts:408`).

**Positive regression scenario.** Sign `ip_corn`, file `refuge_record`, then `order_input` for `seed-corn` with no refuge acres → `REFUGE_REQUIRED` with `enablingTool: 'order_input'`; with 25/100 acres → `OK`, `required: true`, `persistedViaAttestation` and the values stamped on the lot; with 10/100 → `REFUGE_SHORTFALL` with `requiredRefugePct: 0.2`.
**Negative regression scenario.** Sign `ip_corn` without filing `refuge_record` → the order is still `REFUGE_REQUIRED` (fails closed); a caller-supplied `refugeAcres` cannot substitute for the filed record once persisted identity exists; an `ethanol_processor` contract (no refuge flag) never triggers the gate.

---

## M-64-3 — Medium — Planting-side refuge check unreachable (still open)

**Finding (source-verified).** `registry-work-order-planting.ts#createPlantingWorkOrder:1618-1660` evaluates the refuge check only when `refugeRequirementForSeedProduct(proposed.state, seedProductId) !== undefined || refugePolicy === 'strict'`. The first term is always false (M-64-2). The second term calls `seedOrderRefugeCheck({policy:'strict', state, productId, refugeAcres, refugeTotalAcres})` (`input-market.ts:329-389`), whose strict branch delegates to the same `refugeOrderGate` — which returns OK when no signed requirement exists. So the `if` body can never observe `REFUGE_REQUIRED`/`REFUGE_SHORTFALL`, and no plant order is ever refused for refuge shortfall. `refugePolicy: 'strict'` is a caller label that cannot create a requirement; when a signed requirement *does* exist, the code even echoes non-strict `refugePolicy` in `ignoredArgs` (`:1650-1656`). There is no persisted planted-refuge seam (`CHANGELOG.md:153`).

**Impact (Medium).** The planting-side half of the refuge mechanic is dead. `README.md` prior finding F25-04 (`identity-preserved-contract-grain-farmer/03-seed.md`) and `testing-readiness/product-boundary-probe/03-refuge-acres.md` are historical leads that agree; current source confirms the activation condition still cannot be met.

**Exact fix.**
1. `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck` (`:344-376`): when `policy === 'strict'` and `refugeRequirementForSeedProduct` is undefined, fall back to a state-backed check: read planted refuge acres from `field.specialtyIdentity` (or a new `plantRefuge` effect field), validate `0 <= acres <= field.acres`, and return `refugeComplianceMet(acres, total)` as `OK`/`REFUGE_SHORTFALL` — not silently OK.
2. `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`: accept `refugeAcres`/`refugeTotalAcres` aliases (already in the `plant_field` schema), validate against `field.acres`, carry them in `WorkOrderEffectData`, and stamp the persisted planted-refuge record onto `field.specialtyIdentity` at completion in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`.
3. Remove `refugePolicy === 'strict'` as the sole activation key; activate on persisted field refuge evidence plus the programme requirement. Keep `enablingTool: 'order_input'` and `ignoredArgs` honesty.

**Positive regression scenario.** With a signed refuge programme: plant a 100-acre field with 20 persisted refuge acres → planting proceeds; with 10 → `REFUGE_SHORTFALL` with `enablingTool: order_input` and no work order created. With `refugePolicy: 'strict'` and 20 persisted field acres → passes; with 10 → refused.
**Negative regression scenario.** No signed programme, no persisted field refuge, no `refugePolicy` → plant proceeds (no false block). A caller-supplied `refugePolicy: 'strict'` alone can neither manufacture a block nor waive a real shortfall; a caller-supplied `refugeAcres` label cannot substitute for persisted field acres.

---

## SS-06 — Medium — `get_observation` hides pending seed deliveries (`input_order` vs `input_delivery`)

**Finding (source-verified).** `src/farmbench/engine/observe.ts:341-344` builds the logistics `pendingInputs` count from `state.scheduled.filter(item => item.kind === 'input_order' || item.kind === 'fuel_delivery')` with `enablingTool: 'schedule_delivery'`. `placeInputOrder` writes `kind: 'input_delivery'` (`input-market.ts:911`), and grep shows the literal `'input_order'` occurs only at `observe.ts:342` anywhere under `src/farmbench`. Therefore `get_observation` always reports `pendingInputs: 0` for actual seed/input orders and names the wrong enabling tool. The data is reachable only through `get_input_market` (`market-input-read.ts#inputMarketExtras` → `input-market.ts#inputMarketObservation`, which correctly filters `input_delivery`), and `SEED_INVENTORY_SHORTAGE` alerts are likewise absent from the main observation.

**Impact (Medium).** Hidden state / material agent friction on the primary grounding tool: an agent that relies on `get_observation` cannot see that seed is in transit or when it will arrive, contradicting `lat.md/tools.md:31` ("`pendingInputs` lists paid-but-undelivered input orders with their due day"). Not a core-loop blocker because `get_input_market` is phase `*` and provider-visible.

**Exact fix.** In `src/farmbench/engine/observe.ts#buildObservation` (`:334-345`): change the filter to `item.kind === 'input_delivery' || item.kind === 'fuel_delivery'`, set `enablingTool: 'get_input_market'`, and optionally spread `inputMarketObservation(state).seedShortageAlerts` into the observation alert list so `SEED_INVENTORY_SHORTAGE` surfaces on the primary read. Update the `logistics` type at `:2800` if the semantics change.

**Positive regression scenario.** Place a seed order, then call `get_observation`: `logistics.pendingInputs === 1` and `enablingTool === 'get_input_market'`; an active plant order short of seed produces a `SEED_INVENTORY_SHORTAGE` alert in the same observation.
**Negative regression scenario.** With no scheduled input deliveries, `pendingInputs === 0` and no seed-shortage alert; a `fuel_delivery` still counts; a cancelled seed order no longer counts.

---

## SS-07 — Medium — `relicense_seed` charges the 50,000c fine repeatedly (non-idempotent)

**Finding (source-verified).** `src/farmbench/tools/registry/inputs.ts#relicense_seed` (`:523-592`) computes `receiptKey = seed_receipt:<lotId>` (`:540`) and writes `specialtyIdentity.licensingReceipt` plus `traitLicensed: true` (`:570-578`), but never checks whether the lot is already relicensed or the receipt exists before posting the `losses`/`cash` fine of 50,000c (`:553-569`). A second call on the same lot charges the fine again and rewrites the lot — a destructive retry on a recovery path the design expects to be safe (`prompt §3`: "rejection codes are specific and non-destructive; retry and recovery paths work").

**Impact (Medium).** An accidental duplicate recovery call burns 50,000c, which can push a thin-margin persona toward bankruptcy (bankruptcy is authoritative in `scoring.ts#scoreFarmRun`). No money is minted, so this is Medium not Critical.

**Exact fix.** In `src/farmbench/tools/registry/inputs.ts#relicense_seed`, after resolving `lot` (`:536-539`), add an early return:
```
if (lot.seedLot.traitLicensed === true ||
    lot.specialtyIdentity?.licensingReceipt === `seed_receipt:${seedLotId}`) {
  return { state, code: 'OK', data: { seedLotId, traitLicensed: true, fineCents: 0, alreadyRelicensed: true } };
}
```
before the `fineCents > cashCents` check and any `postLedgerEntry`.

**Positive regression scenario.** First call on a `traitLicensed:false` lot charges 50,000c and sets `traitLicensed: true` + receipt; a second call returns `OK/alreadyRelicensed` with `fineCents: 0` and unchanged cash/ledger; the relicensed lot then plants without `LICENSE_REQUIRED`.
**Negative regression scenario.** Unknown lot id or lot without `seedLot` → `UNKNOWN_ID` with no charge; insufficient cash → `INSUFFICIENT_FUNDS` with `borrow_operating_line`, no ledger entry, no mutation; applying `relicense_seed` to a certified lot (already `traitLicensed: true`) returns `alreadyRelicensed` with zero fine.

---

## SS-08 — Medium — Default 0.9 standing fill undisclosed; ETA notice mislabels it as rationing

**Finding (source-verified).** `input-market.ts#inputAvailability:176-183` returns `round(min(stock, requested) * (0.8 + 0.2 * reputation))`. `placeInputOrder` passes `supplierScore/100` (`:686-694`); the default score is 50 (`reputation.ts:65, 372-381`), so the factor is 0.9 and every seed order returns `PARTIAL_FILL` (`:977`). `market-input-quote.ts#inputMarketQuote:143-149` computes `available = 0.9 × capUnits` the same way. Neither result publishes the fill factor (the order result exposes `supplierStandingScore`/`supplierStandingPriceMultiplier` at `:993-994` but no fill percentage). Because `fulfilledQuantity < requestedQuantity`, `registry/inputs.ts:429-470` appends `INPUT_ETA_REVISED` on every seed order even when `activeRationingShock` returns undefined (no seed shock — SS-05), with the message `Order rationed; revised delivery ETA tick ...`.

**Impact (Medium).** Hidden economics and a materially misleading recurring alert: the agent cannot tell it must order ≈ N/0.9 units to receive N, and "rationed" implies a supply shock that does not exist. This is consistent with the *intent* that neutral standing yields a 0.9 factor (`input-market.ts:684-685`, `lat.md/tests/unit.md:505`) — the defect is disclosure/labels, not arithmetic.

**Exact fix.**
1. `src/farmbench/engine/input-market.ts#placeInputOrder`: add `standingFillFactor: 0.8 + 0.2 * supplierStandingFactor` and `fillBasis: 'supplier_standing'` to the returned `data` (near `:990-1022`).
2. `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`: add the same `standingFillFactor` field to the quote (near `:191-221`).
3. `src/farmbench/tools/registry/inputs.ts` (`:440-470`): when `shockName === undefined`, change the notice message to `Order partially filled (supplier standing); revised delivery ETA tick ...` while keeping the `INPUT_ETA_REVISED` code; keep the shock-naming text when `activeRationingShock` returns a record.

**Positive regression scenario.** At default standing, quote and order both report `standingFillFactor: 0.9` and `fulfilledQuantity === 0.9 * requestedQuantity`; the notice names supplier standing; ordering `ceil(N/0.9)` yields at least N delivered seed units.
**Negative regression scenario.** With supplier standing score 100, `standingFillFactor: 1`, full fill and no standing-driven ETA notice; with a real seed rationing shock (after SS-05), the notice still names the shock and `rationingPct < 100`; a `STOCK_OUT` order posts no cash.

---

## SS-09 — Low — `lat.md/tools.md` refuge description overstates the gate

**Finding (source-verified; doc-only).** `lat.md/tools.md:53` says `refugeOrderGate` "echoes caller-supplied `refugeAcres`/`refugeTotalAcres` as `ignoredArgs` and checks the persisted refuge seam against `REQUIRED_REFUGE_PCT` (20%)". In source (`input-market.ts:1268-1283, 1320`) the caller attestation is *used* when no persisted identity exists and only echoed once one exists. `lat.md/marketing-channels.md:123-125` calls the 20% share "a published obligation the agent must honour when ordering", but no shipped programme can enforce it (M-64-2). `CHANGELOG.md:153` records "planted-refuge acres still have no persisted seam" as a product decision.

**Impact (Low).** Localized documentation drift; an agent reading the design docs would believe a fail-closed order/plant block that the source cannot perform.

**Exact fix (docs only; no source change in this audit).** Edit `lat.md/tools.md:53` to describe attestation-first behavior (`persistedViaAttestation`) and state that no shipped programme currently carries a refuge requirement; edit `lat.md/marketing-channels.md:123-125` to mark the 20% share advisory until M-64-2/M-64-3 are fixed. Keep `CHANGELOG.md:153` product decision accurate.

**Positive regression scenario.** Design docs match the `refugeOrderGate` branches (attestation on first order, persisted seam thereafter) and no doc claims an enforceable order/plant refuge block while M-64-2/M-64-3 are open.
**Negative regression scenario.** After M-64-2/M-64-3 are fixed, docs are updated in the same change so they do not understate the new enforcement.

---

## Resolved since prior audit (not re-reported open)

- **M-64-1 — resolved (source-verified).** `systems.ts#catalogSystemOptions:75-113` unconditionally enables the shock system when `catalog.supplyShocks` exists; called from `dispatcher.ts:437` and `facade.ts:305`. Prior `realism_v1`/positive-multiplier condition is no longer current. Whether shocks reach *seed* is SS-05.
- **SS-01 — resolved (source-verified).** `input-market.ts#consumeSeedInventoryForPlantOrder:1489-1548` with `ALREADY_CONSUMED` guard; called at `registry-work-order-planting.ts:1673` and `scheduler/index.ts:1448`.
- **SS-04 — resolved (source-verified).** `placeInputOrder:676-740` derives fill from cap + persisted stock + supplier standing + shocks; caller `supplierStockUnits` ignored and echoed (`:682-683, 1021`).
