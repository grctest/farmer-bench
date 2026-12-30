# 04 — Rock ingestion

Trace `rockIngestionOutcome`; does hitting rock without a trap cause real damage and repair cost?

**Verdict: PASS on the repair bill; FAIL on the trap mitigation being reachable; FAIL on the
zoned path billing the repair once per zone.**

## Source trace

- `src/farmbench/engine/harvest.ts#rockIngestionOutcome` (line 542): with
  `rockPresent && !trapEngaged` returns `{ damageCostCents: ROCK_INGESTION_DAMAGE_CENTS (25,000),
  downtimeDays: ROCK_INGESTION_DOWNTIME_DAYS (2) }`, else zero.
- Whole-field harvest: `crop-completion-harvest.ts:1137-1146` builds `rockOutcome` and
  `postHarvestLedger` (crop-completion-harvest.ts:552-650) posts a balanced
  `repairs`/`cash` entry for `rockOutcome.damageCostCents` (line 630-649) and, on the seeded
  `stones.damage` roll, an extra `Harvester stone damage` repair (8,500c × load) plus a
  condition loss (line 575-628).
- Zoned harvest: `crop-zone-commit.ts:458-468` builds the same outcome, and
  `settleZonedRockIngestion` (crop-zone-commit.ts:995-1080) repeats the same postings.
- Call chain: `applyFieldOperationCompletion` → `applyCropWorkOrderCompletion`
  (`crop-completion.ts:1743`) → `applyHarvestCompletion` (`crop-completion-harvest.ts:666`);
  zoned orders are committed per zone through `applyZoneDECommit` (`crop-zone-commit.ts`).

## Runtime evidence (seed 1, zoned potato, stone load 2)

- `rockIngestionOutcome` fires for every stone-sensitive crop on any field with `stoneLoad > 0`
  (`rockPresent: (field.stoneLoad ?? 0) > 0`, crop-completion-harvest.ts:1146).
- STONY arm ledger after harvest:
  - `POST-000010` — `Rock ingestion repair (WO-002) F-001`: `repairs` debit 25,000 / `cash` credit 25,000.
  - `POST-000011` — **the same memo and amount again**, because the two-zone field commits per zone.
- CLEAN arm: zero repair postings.
- Whole-field STONY arm: one posting (`Rock ingestion repair (WO-002)`), 25,000c.

## What is broken or missing for an AI agent

1. **Zoned double-billing.** On the seed-1 default two-zone field the un-trapped rock bill is
   2 × 25,000 = **50,000c**, not the published 25,000c. A quarter of the rock cost is a duplicate.
2. **No way to engage a rock trap.** `machine.rockTrap.engaged` is read by
   `rockIngestionOutcome` via `harvestMachine?.rockTrap?.engaged` and
   `effectData.rockTrapEngaged`, but no tool writes it:
   `rg "rockTrap"` under `src/farmbench/tools` returns zero writers; `configure_machine` has no
   trap field; no opening machine carries `rockTrap` (seed-1 `get_machinery_status` shows none);
   `rockTrapEngaged` is a `HarvestEffectData` field (`scheduler/work-orders.ts:237`) that no
   public schema exposes (`input-schema-fallbacks.json` contains no `rockTrapEngaged`).
   The documented "engaged trap shrugs rock" branch is therefore unreachable except via the
   `order.machineId === 'CONTRACTOR'` contractor-combine exemption.
3. `rockIngestionOutcome` is also evaluated for non-combine root lifters (a potato lifter has no
   rotor), so the 25,000c "rock ingestion" bill applies to any crop on stony ground.

## Fixes

- `src/farmbench/engine/crop-zone-commit.ts#settleZonedRockIngestion` — split the per-zone
  consequence so the repair bill and downtime are posted **once per work order** (guard with a
  work-order-level flag on the order/settlement, or hoist the call out of the per-zone loop in
  `applyZoneDECommit`).
- Expose the trap: add a `rockTrap` field to the `configure_machine` schema/handler
  (`src/farmbench/tools/registry/machinery-configure.ts`) writing `machine.rockTrap.engaged`, or
  seed `rockTrap` on combines that carry a factory trap (`src/farmbench/catalog/equipment.ts`).
- Gate the rotor-damage branch on a combine harvest (`isCombineHarvestCrop(cropId)` or a
  combine machine bound) in `crop-completion-harvest.ts:1137` and `crop-zone-commit.ts:458`.
