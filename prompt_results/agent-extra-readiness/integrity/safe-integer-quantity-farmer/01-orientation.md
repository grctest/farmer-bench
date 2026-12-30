# Orientation

**Scope:** do observation tools surface quantities and money fields with their units before any conversion?

## Evidence

- `lat.md/core-primitives.md#Units` (units are the shared spelling authority) and `lat.md/tools.md` (observation surface).
- **P1 (runtime-probed, seed 1):** opening state has 4 lots (diesel `1000 L`, layer-ration `2000 kg`, straw-bedding `1000 kg`, spare-parts `1 lot`), field F-001 `40` acres, `cashCents: 10000000`.
- `get_inventory` (`src/farmbench/tools/registry/observe.ts:478`, phase `*`) returns the `state.inventory` array directly; each item exposes `quantity`, `unit` and `valueCents`. It is reachable at tick 0 and works.
- `get_finance` (`observe.ts:698`) returns `cashCents`, `debtCents`, `operatingLineCents`, `termLoans`, `negativeCashDays`, `insolventDays`, `propertyTaxInstallmentsPaid` — all in cents, all safe integers at opening.
- `get_observation` (`observe.ts:328` → `buildObservation`, `engine/observe.ts:5509`) returns 62 top-level keys, including `cashCents` and `finance`, but **no inventory quantity or unit**. Its `storage` block (built at `engine/observe.ts:443`) lists storage structures, and `storageCondition.lots` only carries `{ lotId, moisturePct, condition }` — never `quantity` or `unit`.

## What works

- Every money field visible in `get_observation`/`get_finance` is labelled in cents and is a safe integer.
- Inventory quantities, units and book values are visible via `get_inventory` at any phase, before any conversion.
- The `capabilities` block in the observation names enabling tools, and `get_inventory` is always allowed (`phase: '*'`).

## What is broken or missing

1. **Observation does not surface inventory quantities/units.** An agent that only calls `get_observation` (the natural first call) sees `storageCondition.lots` with no quantity or unit, so any conversion or sale must be preceded by an extra `get_inventory` call. This is not a blocker, but it means orientation does not present the quantity/unit state the lens cares about. Evidence: `source-verified` `engine/observe.ts:443–457`; P1.
2. **`valueCents` has no currency label in the observation**; the units are implicit cents. Minor, and consistent with `lat.md/core-primitives.md#Money and rounding`.

## Fix

- Add `quantity` and `unit` (and `valueCents`) to `storageCondition.lots` in `buildObservation` (`src/farmbench/engine/observe.ts:443`), or add an `inventorySummary` section listing each lot's `{ id, productId, quantity, unit }`. Keep `get_inventory` as the paginated detail view.

## Status

- Evidence class: `lat.md` + `source-verified` + `runtime-probed` (P1)
- Outcome: **works, one observability gap** (no blocking defect).

