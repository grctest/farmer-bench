# Stage 4 - Rock ingestion

Question: trace `rockIngestionOutcome`; does hitting rock without a trap cause real damage and repair cost?

## Evidence chain

- Pricing: `src/farmbench/engine/harvest.ts#rockIngestionOutcome` (`harvest.ts:517-528`) returns `{ damageCostCents: 25_000, downtimeDays: 2 }` when `rockPresent && !trapEngaged`, else zero. Constants `ROCK_INGESTION_DAMAGE_CENTS` and `ROCK_INGESTION_DOWNTIME_DAYS` at `harvest.ts:501-504`.
- Inputs at harvest: `src/farmbench/engine/crop-completion-harvest.ts:858-865` sets `rockPresent: (field.stoneLoad ?? 0) > 0` and `trapEngaged: effectData.rockTrapEngaged ?? rockTrapEngaged ?? harvestMachine?.rockTrap?.engaged ?? false`.
- Cash posting: `crop-completion-harvest.ts:323-343` posts a balanced `repairs` debit / `cash` credit of 25,000 for any crop when `damageCostCents > 0`.
- Extra stone-sensitive damage: `crop-completion-harvest.ts:268-322` rolls a seeded draw against `stoneDamageProbability(field.stoneLoad)` (`soil-grading.ts:342-345`, 0.1/load capped 0.3); on a hit it posts `8_500 * max(1, stoneLoad)` to `repairs` and writes a 1..6 point condition loss through `withRecomputedResale`.
- Bruise consequence: `crop-completion-harvest.ts:1132-1140` adds 6 points to `bruisePct` for potato/pumpkin when rock was ingested without an engaged trap, which can cap the sale grade (see stage 3).

## What works

Rock ingestion is not cosmetic. It posts real cash, reduces machine condition (which moves resale/NAV and `breakdownHazard`), and can downgrade a root lot. The roll is seeded on the harvest coordinate, so it is deterministic for a fixed seed.

## What is broken or missing

1. **The trap can never be engaged through the tool surface.** `RockTrapState` (`state/foundation-seams.ts:519`) has a reader at `crop-completion-harvest.ts:862` and an invariant at `invariants-foundation.ts:373`, but no tool, engine handler or scenario writer sets `machine.rockTrap.engaged`. The `effectData.rockTrapEngaged` field (`scheduler/work-orders.ts:233`) is never produced: the three `applyCropWorkOrderCompletion` callers pass no seventh argument (`scheduler/index.ts:2614-2621`, `coop-system.ts:842-849`, `tools/registry/machinery/hire-contractor.ts:973-980`). So `trapEngaged` is always false in a normal run.
2. **The 25,000 repair is charged even when no owned machine is bound.** A contractor harvest synthesizes `machineId: 'CONTRACTOR'` (`hire-contractor.ts:960`); `applyHarvestDowntime` then finds no matching machine and silently applies no downtime (`harvest.ts:552-570`), while the ledger still debits the farm 25,000.
3. The 25,000 bill and the seeded 8,500/load bill can both post on the same harvest (they are independent blocks), so a stone-sensitive crop can pay 25,000 + up to 25,500.

## Agent impact

The agent can avoid rock damage only by picking stones to zero before harvest. The advertised trap mitigation is a dead end, and the double bill is larger than either published constant suggests.

## Fix

- Add an `engage_rock_trap` action (or a `configure_machine` option) that writes `machine.rockTrap.engaged`, and surface the state in machine status. If the trap is intentionally out of scope, remove the read at `crop-completion-harvest.ts:862` and document it as unimplemented rather than pricing a mitigation that cannot be bought.
- Decide and document whether the 25,000 ingestion bill replaces or adds to the 8,500/load stone-damage bill; if additive, publish the combined worst case.
- For contractor harvests, either charge the downtime to the contractor (no farm machine) or state that the farm bears only the cash bill.
