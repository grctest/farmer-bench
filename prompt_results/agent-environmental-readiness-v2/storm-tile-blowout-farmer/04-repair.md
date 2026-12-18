# Stage 4 — Repair

Question: can the agent order repairs that restore capacity at a cost?

## What works

- **source-verified** `repair_tile` (`src/farmbench/tools/registry/infrastructure.ts:1044-1139`)
  refuses when there is no blowout (`NO_BLOWOUT`) or not enough cash (`INSUFFICIENT_CASH` with
  `borrow_operating_line`), posts a balanced `structures`/`cash` entry for
  `tileBlowoutRepairCostCents`, calls `repairTileBlowout`, marks the first bound non-terminal
  `repair_tile` order complete with `repairCostCents: 0`, and reports
  `restoredDrainageMmPerDay`.
- **source-verified** `#repairTileBlowout` (`src/farmbench/engine/tile-drainage.ts:592-600`)
  clears the blowout and blocked outlet and raises `tileCondition` to at least 0.9, so
  capacity is restored (not to design, since 0.9 caps a repaired run).
- **source-verified** a queued repair order that completes through the scheduler posts its
  stored cost and repairs the field (`src/farmbench/engine/crop-interventions.ts:178-232`,
  dispatched once for `construct`/`repair_tile` from `src/farmbench/engine/scheduler/index.ts:2616-2706`).
- **source-verified** the blowout alert names `repair_tile` (`src/farmbench/engine/observe-alerts.ts:1241-1249`).

## Gaps

- **source-verified** `repairTileBlowout` never restores `waterwayCondition` (F1); with a real
  waterway fraction this leaves permanent sediment/conveyance damage (N1 currently masks it).
- **source-verified** `applyTileRepairCompletion` posts the stored cost without checking
  `tileBlowout`, and the direct tool zeroes only the first matching order (F2, latent because
  no public path creates a second order).
- **source-verified** direct repair is cash-only: it consumes no machine, operator or labour,
  while the queued order needs a `construct` machine and operator
  (`src/farmbench/engine/scheduler/index.ts:252-267`). The starting fleet has no
  construct-capable machine (`src/farmbench/catalog/data/equipment.json:1001-1062`; the
  cheapest is the 3,000,000-cent skid loader, `411-439`), so the queued order cannot run until
  one is bought or leased, and the direct tool is the only early path.
- **source-verified** the queued order is gated on field trafficability
  (`scheduler/index.ts:964-999`), which is often poor right after a blowout in wet weather; it
  can pause and auto-cancel after 21 paused days (`scheduler/carry-over.ts:90-115`), after
  which the tile stays blown with no re-queue.
- **source-verified** the repair (and install) cash is posted to the `structures` asset
  account, which NAV's structures bucket ignores (`ledger.ts:71`, `scoring.ts:784-796`), so
  the balance sheet and NAV disagree (N11).

## Fix

- `src/farmbench/engine/tile-drainage.ts#repairTileBlowout`: restore `waterwayCondition`.
- `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion`: return early unless
  `field.drainage.tileBlowout === true`; zero every matching order (F2).
- Either give the direct tool an explicit "cash shortcut" notice or route it through the same
  machine/labour gate as the order.
