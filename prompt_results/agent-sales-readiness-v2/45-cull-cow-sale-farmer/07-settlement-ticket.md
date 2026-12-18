# Stage 7 - Settlement ticket

Question: trace the cash or receivable posting and the herd-state mutation when the cull leaves the farm.

Docs read: `lat.md/finance.md` (Ledger), `lat.md/scoring.md` (NAV and outcomes; Settlement trust boundaries), `lat.md/livestock.md` (Herds), `lat.md/livestock-systems.md` (Herd-state settlement).

## Live settlement chain (source-verified)

`manage_livestock action:sell` (`src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`, 2720):
1. `liveHeadSaleGateBlock` (2640) -> `livestockSaleGate` -> `saleGateForHerd` (blocks before money).
2. `removeHeadAndValue(herd, head, {status:'sold', animalIds})` (`src/farmbench/engine/livestock-value.ts`, 140) writes head and `valueCents` down proportionally, retires tracked animals, re-apportions poultry batches; it throws unless `valueRemoved + remaining === startingValue`.
3. `appendHerdMovement(..., {kind:'sale', head, premisesId, animalIds})` (`src/farmbench/engine/livestock-movements.ts`, 128).
4. `livestockSaleBookValueEntries(valueRemovedCents, {proceedsCents: netRevenueCents, proceedsAccountId: 'cash', writeOffCents})` (`livestock-value.ts`, 369) builds one balanced posting: debit cash, credit livestock (+ write-off), debit losses for a shortfall, credit `livestock_sales` for a margin.
5. `postLedgerEntry` (`src/farmbench/engine/ledger.ts`) and `finance.cashCents = accountBalanceCents(ledger,'cash')` (2990-2993).
6. `recordSaleReputation(state,'livestock_buyer', netRevenueCents)` (`src/farmbench/engine/reputation.ts`, 252; call at 2986).
7. Transport mortality is removed as a `death` movement and posted as a write-off; a `dispose` care task is recorded when mortality > 0.

`cull_livestock` (`src/farmbench/tools/registry/animal-care.ts`): `removeHead` (222) -> `removeHeadAndValue`; `recordSale` (264) posts cash debit / livestock credit / margin to `livestock_sales` (or a `livestock_sales` debit on a loss); no reputation call.

## What works (runtime-probed, seed 1)

- **Cash is real.** Sell 1 layer head: `netRevenueCents 118`, cash delta +118, `herdValueRemovedCents 800`. Cull: payout 116, cash delta +116.
- **Book value leaves the herd once.** `removeHeadAndValue` enforces the balance identity, and the posting has proceeds debit and livestock credit.
- **NAV moves consistently with cash - book value.** Sell: NAV delta -682 (= +118 cash - 800 livestock). Cull: NAV delta -684 (= +116 - 800). The committed reference artifact records -683 for the cull scenario (`docs/reference/scripted-year-baseline.json`, `mechanicScenarios[livestock_cull_auction]`, seed 1, `targetValueFlowCents: 116`).
- **Scoped sale removes named animals** and stamps their ids on the movement (capped at 500).

## What is broken or missing for an AI agent

1. **The herd record survives a whole-herd sale.** Probe P1: `sell head:60` -> `herdsAfter: 1`, `headAfter: 0`, `valueAfter: 0`. `cull_livestock` of 60 head -> `herdsAfter: 0` (`removeHead` filters `remaining <= 0`), and processor pickup filters too (`registry-livestock-sales.ts`, 1466). `sellLivestock` never filters (`livestock[index] = ...` at 2973-2985).
2. **The empty herd keeps product units and can still collect.** Probe P3: patched `productUnits: 100`, sold all 60 head, then `collect {product:'eggs'}` returned `OK` and minted lot `LIV-H-001-0-1-morning-3` (100 eggs, 2,667 cents). `removeHeadAndValue` never scales `productUnits`; `resolveProductUnitDraw` (`registry-livestock.ts`, 455) has no head guard. The empty record stays in the observation and `get_herd_status` (`head: 0`), and no tool can delete it (`head <= 0` is refused).
3. **Buyer standing moves only on the sell outlet.** `cull_livestock`'s `recordSale` does not call `recordSaleReputation`, so the cull-to-standing edge is absent there (`finance.md`/`scoring.md#Settlement trust boundaries` describe standing as the counterparty authority shared by outlets).
4. **Gross price is reported, net posted** (Stage 6).
5. **The weaned-head premium is not settled on a live sale.** The gate result carries `weanedHeadPremiumCents` (`livestock-sale-gate.ts`, 488-491) and NAV prices it (`weanedHerdNavCents`, `livestock-value.ts`, 278); `sellLivestock` ignores it and `livestockSaleBookValueEntries` receives no premium, so the premium disappears from NAV without cash.
6. **Movement certificate is not consumed** by the sale (Stage 4), so the ticket's paper trail can overstate transfers.

## How to fix

- In `sellLivestock`, after removal: drop the herd when `head === 0` (match `removeHead`/processor behavior), and scale or zero `productUnits`/`productUnitsByProductId` proportionally (or guard `collect` on `head > 0`).
- Call `recordSaleReputation` from `cull_livestock` (or route both outlets through one settlement helper).
- Add `weanedPremiumCents` to the sale settlement (cash or an explicit write-off line) when weaned head is sold.
- Return `netCentsPerHead` beside `priceCentsPerHead`.

## Evidence

- source-verified: `registry-livestock.ts#sellLivestock`; `animal-care.ts#removeHead`/`recordSale`; `livestock-value.ts#removeHeadAndValue`/`livestockSaleBookValueEntries`/`weanedHerdNavCents`; `livestock-sale-gate.ts` (weaned fields); `reputation.ts#recordSaleReputation`.
- runtime-probed (P1/P2/P3, seed 1): cash deltas 118/116; NAV deltas -682/-684; whole-herd sell leaves 1 herd at head 0, cull leaves 0; empty herd collects 100 eggs into a 2,667c lot.
- committed-artifact: `scripted-year-baseline.json` `mechanicScenarios[livestock_cull_auction]` = `{seed:'1', profitCents:-683, targetAccount:'cash', targetValueFlowCents:116, toolCodes:[{tool:'cull_livestock', code:'OK'}]}`.
