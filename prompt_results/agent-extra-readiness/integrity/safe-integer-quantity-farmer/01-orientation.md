# Stage 1 - Orientation

Do observation tools surface quantities and money fields with their units before any conversion?

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:3336-3343`) exposes cash, inventory lots (with `unit`), herds, fields and work orders. Inventory lots carry their native `unit` (`kg`, `lb`, `cwt`, `t`, `bu`, flower bunches) in the state shape (`InventoryLotState`), so the agent sees the unit before choosing a conversion.
- Unit vocabularies are centralized: `core/units.ts#CANONICAL_UNITS` is the spelling authority by dimension, and `postharvest.ts#lotQuantityKg` rejects unknown units instead of pricing them as kilograms (`postharvest.ts:215-248`).
- Money is integer cents by convention and type (`Money`, `moneyFromCents`), and `formatCents` renders reports through `bigint` (`lat.md/core-primitives.md#Money and rounding`).

## What is missing / residual risk

- The observation shows lot quantities but not whether a lot's unit is convertible to kg (a bushel crop needs a published test weight; `lotQuantityKg` returns undefined otherwise). The agent discovers the failure only when a tool rejects it.
- No unit is shown next to `finance.cashCents` beyond the documentation; the tool result labels cents.

## Verdict

Functional.
