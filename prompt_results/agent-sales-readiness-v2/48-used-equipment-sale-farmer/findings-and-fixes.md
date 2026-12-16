# Findings and fixes — used equipment sale

Verdict **READY**: `sell_machine` is engine-priced, gated and fully posted. Remaining items are boundary-trust and disclosure nits.

## F1 [Medium] `sellMachine` trusts caller proceeds and cash flag

- **Where:** `src/farmbench/engine/equipment-acquisition.ts#sellMachine` (`:78-99`).
- **Why:** the helper accepts `proceedsCents` and `cashAlreadyPosted`; the only current caller
  (`tools/registry/machinery.ts:1588`) passes the engine quote, but a future caller could mint cash or
  double-post it.
- **Fix:** derive the quote from the machine and clock inside the helper, and always post cash there.
- **Evidence:** source-verified.

## F2 [Medium] NAV book mark can be stale versus the sale quote

- **Where:** `machine.resaleValueCents` (NAV, `scoring.ts:775-777`) vs
  `machineSaleQuoteCents(machine, clock)` (`machinery.ts:1889-1894`).
- **Why:** `resaleValueCents` is stamped when condition changes; the quote is recomputed with the current clock. No assertion ties them.
- **Fix:** price NAV from the same quote function or assert equality in the sale.
- **Evidence:** source-verified.

## F3 [Low] Two "resale" numbers with unlabelled meanings

- **Where:** `resaleValueAtCondition` (linear) vs `realisticResaleValueCents` (hours/age/haircut);
  result fields `conditionAppliedCents` and `proceedsCents` (`machinery.ts:1600-1615`).
- **Why:** an agent may expect the linear value to be paid.
- **Fix:** label both and document the haircut.
- **Evidence:** source-verified.

## F4 [Low] Opening-fleet sales nearly always book a loss

- **Where:** `machineBookValueCents` (`machinery.ts:1902-1917`), posting at `tools/registry/machinery.ts:1544-1585`.
- **Why:** the basis for opening machines is full-condition value while proceeds are realistic (condition/haircut), and the equipment ledger cap is global.
- **Fix:** use a per-machine remaining basis and document the opening basis.
- **Evidence:** source-verified.

## F5 [Low] `MACHINE_IN_USE` lacks operation/field context

- **Where:** `tools/registry/machinery.ts:1508-1530`.
- **Why:** the agent gets order ids and `cancel_work_order` but not what the orders are doing or the wait option.
- **Fix:** include operation/field and a completion alternative.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `sell_machine` is registered and settles real proceeds.
- **source-verified** Condition moves the quote through `resaleValueAtCondition` → `realisticResaleValueCents` → `machineSaleQuoteCents`.
- **source-verified** `resaleValueCents` is live persisted NAV state, recomputed on condition writes.
- **source-verified** `MACHINE_IN_USE` blocks a bound machine explicitly before cash, with order ids.
- **source-verified** Caller price labels are ignored and echoed.
- **source-verified** Gain/loss against book value is posted to `other_income`/`equipment_disposal_loss`, and the machine is removed from NAV while cash is added.
