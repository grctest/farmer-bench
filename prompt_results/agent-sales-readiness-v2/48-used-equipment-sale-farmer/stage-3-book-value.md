# Stage 3 — Book value

Book value is now a live state-derived quantity rather than a zero for opening assets. The sale debits exactly the computed carrying value and books the difference as gain or loss.

## What works

- `machineBookValueCents` (`src/farmbench/engine/machinery.ts:1147-1162`) uses `machine.purchaseCostCents ?? fullConditionValueCents(machine)`. When a purchase cost exists it is capped by the equipment-ledger balance; when absent (opening fleet) it returns the full-condition basis, so opening-asset disposals no longer mint pure `other_income`.
- Opening fleet stamps `fullConditionValueCents: resale_value_cents × STARTING_FLEET_VALUE_FACTOR` (`src/farmbench/engine/scenario.ts:361-363`), and in-run `buy_machine` debits the `equipment` ledger by the purchase cost (`tools/registry/machinery.ts:463-483`).
- `sell_machine` calls `machineBookValueCents(machine, accountBalanceCents(state.ledger,'equipment'))` at `:553-556`, so the ledger cap is applied live.

## What is broken or missing for an AI agent

- Basis can still mismatch the ledger for used machines bought with factory options: `fullConditionValueCents` is set from `used_price_cents ?? costCents` (`tools/registry/machinery.ts:438-440`) while `purchaseCostCents` includes option adjustments, so the book value and the pricing basis can diverge.
- `get_machinery_status` returns `bookValueCents` computed **without** the equipment-ledger cap (`tools/registry/machinery.ts:293` calls `machineBookValueCents(machine)` with no second argument), so the displayed book can exceed the amount the sale will actually credit.
- The agent cannot see the `equipment` ledger balance through a machine-specific read; no tool returns it alongside the quote.

## How to fix

- Pass the same ledger balance into `machineBookValueCents` in `get_machinery_status` and in `assetSales.machines` (`observe-views.ts:816`).
- Stamp `purchaseCostCents` and `fullConditionValueCents` from one engine-derived basis at purchase so book and quote cannot diverge.

## Evidence

Source-verified: `machinery.ts:1147-1162`; `scenario.ts:361-363`; `tools/registry/machinery.ts:293,438-440,463-483,553-556`; `observe-views.ts:816`. Runtime probe unavailable (F-08).
