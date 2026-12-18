# Stage 4 - Delivery slots

**Prompt question (section 3.4).** Does a booked `ContractDeliverySlot` bind the florist delivery to a real due day, with `contractPricingType` driving the settlement variant?

**Verdict: advisory-only.** The slot is validated once at signing and then displayed. It binds no due day, no phase and no settlement variant, and a missed slot costs nothing.

**Probe commands** (fixed seed `1`):

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts E_slot_and_day_unbound
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts F_missed_slot
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts F_control
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts K_late_settle
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts H_renew_blocked
```

**Observed ledger deltas:** `E_slot_and_day_unbound` **+6,680c** (settled on day 1 into an afternoon walk-in slot for a contract that booked morning/day 200). `F_missed_slot` **-86,593c**, exactly the `F_control` night cost with no contract - the contract contributes **0c**. `K_late_settle` **+66,800c** on day 50 for a day-5 delivery. `H_renew_blocked` **0c**.

```
E_slot_and_day_unbound {"cashDeltaCents":6680,"settle":"OK","settlementDay":1,"bookedDeliveryDay":200,"bookedSlot":"morning","slotConsumed":{"buyer":"florist","slot":"afternoon"},"slotWalkIn":true,"payableCents":6680}
F_missed_slot {"tick":"OK","cashDeltaCents":-86593,"counterpartyStanding":{},"contractStatus":"signed","specialtyScheduledItems":1,"deliveryMissNotices":0}
F_control {"cashDeltaCents":-86593}
K_late_settle {"cashDeltaCents":66800,"settle":"OK","settlementDay":50,"bookedDeliveryDay":5,"payableCents":66800,"shortfallPenaltyCents":0}
H_renew_blocked {"cashDeltaCents":0,"code":"OK","alreadySigned":true,"sameContractId":true,"contracts":1,"slotAfterRequest":"morning"}
```

## Source symbols inspected

| Symbol | Where | Live caller chain |
|---|---|---|
| `ContractDeliverySlot`, `contractPricingType`, `ForwardMarketingContract` | `src/farmbench/engine/markets.ts:239-278` | The forward-marketing rail: `marketing-contracts.ts:1104` checks the slot against the posting clock and `:1144` resolves the pricing variant. Not used by the specialty rail. |
| `SignedSpecialtyContract.deliverySlot` | `specialty-contracts.ts:23` | `string | null`, written only by `sign_specialty_contract` (`markets-specialty.ts:494`). |
| Slot validation at signing | `markets-specialty.ts:410-439` | Against `specialtyProgrammeDeliverySlots` (`specialty-contracts.ts:1069`). The florist list is `[morning, afternoon]`. |
| Delivery day/year and scheduled item | `markets-specialty.ts:440-463`, `:514-532` | `deliveryDay` defaults to the terms day (160) or a caller day; the year rolls if the day has passed. Scheduled item: `{id: SPEC-DELIVERY-<contractId>, dueDay, dueYearIndex, kind: 'delivery', amountCents: null, productId: programmeId}` - no `quantity`. |
| `applyDeliveryWindowMisses` | `src/farmbench/engine/market-system.ts:1023-1090`; called at `:552` (night only) | Filters `item.kind === 'delivery' && (item.quantity ?? 0) > 1e-9 && deliveryWindowMissed(...)`. The specialty item has no quantity, so it is never "missed". |
| `DELIVERY_MISS_PENALTY_CENTS_PER_BU` | `market-system.ts:994` | 8c/bu cash, plus a standing delta - a different unit and rate from the florist 15c/bunch shortfall. |
| Deadline projection | `observe-alerts.ts:655-671` | The only consumer of `deliveryDay`/`deliveryYearIndex`; read-only.
| `delivery_slot` document | `markets-specialty.ts:553-617` | A caller string stored in `contract.documents`; never compared with `contract.deliverySlot`.
| `reserveProcessorSlot` | `markets-specialty.ts:1658-1702` | Slot counter `reserved:<buyer>:<slot>` and a scheduled item with a quantity, independent of any contract.
| Renewal | `markets-specialty.ts:464-480` | Any `signed` contract for the programme short-circuits to `alreadySigned`.

## What works

- Signing rejects an unpublished slot (`VALIDATION_ERROR`, accepted slots echoed) and a day outside 1..365, and the delivery day runs to next year when it has already passed this year.
- The booked day is visible as a deadline with `enablingTool: settle_specialty_contract` (`namedDeadlines`).
- The settlement's own buyer/slot accounting is real: a reservation is consumed, otherwise a walk-in is recorded (`slotWalkIn: true` in the E output).

## What is broken or missing

- **The slot does not bind the delivery.** A contract booked for morning/day 200 settles on day 1 in the afternoon; `settle_specialty_contract` never reads `contract.deliveryDay` or `contract.deliverySlot`. See FB-02.
- **A missed slot is free.** `F_missed_slot` and `F_control` have the identical -86,593c night cost, the standing record stays `{}`, no `DELIVERY_WINDOW_MISSED` notice is emitted, and the contract stays `signed` with its scheduled item still present. The scheduled item has no quantity, so `applyDeliveryWindowMisses` skips it; even with a quantity it would charge the forward-contract 8c/bu plus standing, not the programme's 15c/bunch shortfall. See FB-02, FB-03.
- **A late delivery keeps the full premium.** `K_late_settle` pays 66,800c on day 50 for a day-5 slot with `shortfallPenaltyCents: 0`.
- **`contractPricingType` and `ContractDeliverySlot` are the wrong rail.** They belong to `ForwardMarketingContract` (the `sign_marketing_contract`/`settle_due_forward_contracts` machinery), not to `SignedSpecialtyContract`. The prompt's hypothesis - that a `ContractDeliverySlot` binds the florist delivery - is not the implementation: the specialty record has its own free-string slot.
- **The `delivery_slot` document is unbound.** Filing it proves nothing about the booked slot; a contract with a null slot can still file it and settle.
- **No renewal.** After the contract settles, `sign_specialty_contract` returns `alreadySigned` with the old contract id and silently drops a requested afternoon slot (`H_renew_blocked`: `slotAfterRequest: morning`, no `ignoredArgs`). A "recurring" contract can never recur in the same run. See FB-06.

## How to fix

1. In `settle_specialty_contract`, require the clock to be inside the contract's delivery window (`deliveryDay` +/- a published grace) and the phase to match the slot (`morning` -> morning/afternoon phase, `afternoon` -> afternoon/evening phase), returning a named code (`OUTSIDE_DELIVERY_WINDOW` / `WRONG_SLOT`) that leaves cash and inventory unchanged.
2. Add a Night pass that expires overdue contracts and books the programme shortfall (see stage 5), with one stable notice per contract.
3. Bind `delivery_slot` document filing to `contract.deliverySlot !== null`, and the `cool_holding_log` document to `flowerCoolingGate` (stage 6).
4. Allow renewal: a contract whose delivery is complete should roll to `settled`/`expired` so a new one can be signed; echo a rejected slot instead of dropping it.
