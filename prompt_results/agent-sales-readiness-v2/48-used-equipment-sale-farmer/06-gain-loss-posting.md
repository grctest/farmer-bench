# Stage 6 — Gain/loss posting

Question: trace the cash delta and any gain/loss entry; is the difference between book and resale
booked?

## What works

- **source-verified** Book value is `machineBookValueCents(machine, equipmentLedgerBalance)` = recorded purchase cost (capped by the equipment ledger), or the full-condition value for opening-fleet machines with no basis (`machinery.ts:1902-1917`, `:1536-1543`).
- **source-verified** The handler posts one balanced entry: cash debit for proceeds, equipment credit for book value, `other_income` credit for a gain, and `equipment_disposal_loss` debit for a loss (`tools/registry/machinery.ts:1544-1585`).
- **source-verified** The result reports `gainCents`, `lossCents`, `bookValueCents`, `proceedsCents`, `commissionCents` and `transportCents` (`:1595-1620`), and any open auction listing for the machine is closed (`closeMachineAuctionListings`, `:1590`).

## What is missing for an agent

- **source-verified** The gain/loss is computed against a *capped* book value; for an opening-fleet machine the basis is the full-condition value, so a sale at the realistic (condition/haircut) value always books a loss even on a barely-used machine. That is conservative but means nearly every opening-machine sale is a loss.
- **source-verified** The equipment ledger balance is shared across machines, so a single sale's cap can depend on other machines' debits.

Fix: budget the equipment ledger balance per machine (or by remaining basis) instead of a global cap, and document the opening-fleet basis.
