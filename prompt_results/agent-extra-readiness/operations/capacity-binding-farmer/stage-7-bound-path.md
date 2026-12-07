# Stage 7: Bound path

Does an activated order deduct seed exactly once at the right moment?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Planting tool + scheduler |
| Reachable | Yes | Slot available |
| Executed | Yes | Consume on bind |
| Effective | Yes | Inventory decremented once |
| Observable | Yes | `seedSource`, `seedCostCents` |
| Settled | Yes | `seedSettled` stamped |
| Repeatable | Yes | Deterministic |

## Trace

- Tool bind path: `consumeSeedInventoryForPlantOrder` only when `isBoundWorkOrder`
  (`registry-work-order-planting.ts:1569-1583`), then `postPlantingSeedExpense`
  (`registry-work-order-planting.ts:1621-1630`) and `markPlantingSeedSettled`
  (`registry-work-order-planting.ts:1640`, helper at `181`).
- Scheduler promotion path: consumes only when
  `planting.seedSettlementRequired === true && planting.seedSettled !== true`
  (`src/farmbench/engine/scheduler/index.ts:1327-1331`), consuming at `1334-1357` and stamping
  `seedSettled: true` at `1382-1385`.
- Single-settlement guard: the `seedSettled` flag prevents the two paths from double-charging;
  see LOW F04-3 for the reliance on a boolean.
- Shortage: a failed consume leaves the order queued with `SEED_INVENTORY_SHORTFALL`
  (`scheduler/index.ts:1346-1355`).
- Source symbol: `consumeSeedInventoryForPlantOrder` (planting module), `runScheduler`
  (`scheduler/index.ts`).
- Evidence class: source-verified.

## Verdict

Functional. Seed is deducted once, at bind, with a shortage path that keeps the order queued.
