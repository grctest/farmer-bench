# Stage 4 — Rock ingestion

The agent needs hitting rock without a trap to cause real damage and a real repair bill, and needs the trap to be a reachable mitigation. The damage side is partly real: `rockIngestionOutcome` is live at harvest and a seeded roll posts a `repairs`/`cash` debit that updates `finance.cashCents`. But the outcome is used only as a boolean gate — its declared `damageCostCents = 25_000` is never the amount charged, the repair system (`repairMachine`, `repairQuoteCents`) is bypassed, the charge only applies to two root crops, and no tool can engage a trap, so the damage is unavoidable and the mitigation branch is unreachable.

## What works

- `rockIngestionOutcome` (`src/farmbench/engine/harvest.ts#rockIngestionOutcome:278-289`) returns `{ damageCostCents: 25_000, downtimeDays: 2 }` when rock is present and `trapEngaged` is false, and zeroes both otherwise (`ROCK_INGESTION_DAMAGE_CENTS`/`ROCK_INGESTION_DOWNTIME_DAYS` at `:261-265`). Unit tests cover both branches (`tests/unit/engine/crop-protection-harvest-settlement.test.ts:254-256`).
- **Live caller and real cash:** `crop-completion.ts:970-974` calls it at harvest with `trapEngaged = effectData.rockTrapEngaged ?? harvestMachine?.rockTrap?.engaged ?? false` and `rockPresent = (field.stoneLoad ?? 0) > 0`. When `damageCostCents > 0` and the crop is stone-sensitive, a seeded `stones.damage` roll against `stoneDamageProbability` (`:1218-1232`) posts a balanced `repairs` debit / `cash` credit of `8_500 × max(1, stoneLoad)` (`:1233-1247`) and refreshes `finance.cashCents` from the ledger (`:1250-1256`). [[lat.md/machinery-labor#Machinery wear]] [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **The trap cannot be engaged.** `rockTrapEngaged` is declared in `WorkOrderEffectData` (`scheduler/work-orders.ts:133`) and validated (`state/invariants-foundation.ts:792-793`), and `rockTrap` exists on machines (`state/land-state.ts:61`), but **no tool writes either**: `createHarvestWorkOrder` builds `effectData` with header/combine settings only (`tools/registry-work-order-harvest.ts:199-209,344`), and `grep` finds no `rockTrap` in `src/farmbench/tools/**`. `input-schema-fallbacks.json` has no `rockTrap*` key. So `trapEngaged` is permanently false and the `trapEngaged → no damage` branch is unreachable through the public surface. (F-02)
- **The declared damage bill is not the charged bill.** `rockOutcome.damageCostCents` (25,000) is only tested `> 0` (`crop-completion.ts:1218`); the posted amount is a separate hardcoded `8_500 × stoneLoad` (`:1233`). The published constant therefore does not describe settlement and cannot be used by an agent to budget the repair.
- **The repair system is bypassed.** No call to `repairMachine` (`machinery.ts:108`), `repairQuoteCents` (`:417`), `repairPartsDelayDays`, `repairDowntimeDays` (`:386`) or `machineGrounded` (`:233`) appears in the rock path. Machine condition is never degraded by rock, so the "protect machinery from rock ingestion" strategy has no state to protect beyond a one-off cash debit. [[lat.md/machinery-labor#Shop, parts and preventive maintenance]]
- **Stochastic and crop-gated.** Damage requires `STONE_SENSITIVE_CROPS.has(crop.id)` (`crop-completion.ts:1218`) and a roll below `stoneDamageProbability = min(0.3, load × 0.1)` (`soil-grading.ts:185-188`); a stony corn field or a lucky roll produces no bill even with rock in the rotor. The agent cannot predict or audit the outcome.
- **Trigger input is dead in practice.** `rockPresent` depends on `field.stoneLoad`, which no production initializer sets (F-01), so on a tool-driven farm `rockPresent` is false and this entire block never executes.

## How to fix

- Add a public `configure_machine action='set_rock_trap' { machineId, engaged }` tool (or a `rockTrapEngaged` argument on `harvest_field`) that writes `machine.rockTrap.engaged` and stamps `effectData.rockTrapEngaged` (`work-orders.ts:133`), plus a fallback-schema key so native tool callers can send it. Make the trap cost a part/price and a one-time engage action so mitigation is a real trade-off.
- Post `rockOutcome.damageCostCents` (or a documented engine-derived quote via `repairQuoteCents`) as the actual ledger amount, and call `repairMachine`/`applyMachineWear` so condition drops; route the delay through `repairDowntimeDays` and `machineGrounded` instead of a hardcoded report field.
- Remove the `STONE_SENSITIVE_CROPS` gate on *physical* damage (any crop lifting rock should chip a knife) and expose the seeded roll outcome in the harvest result so an agent can audit it.
- Wire a production `stoneLoad` source first (F-01); without it, no rock-ingestion branch is reachable.

## Evidence

Source-verified: `harvest.ts:261-289`; `crop-completion.ts:970-974,1218-1247,1250-1256`; `soil-grading.ts:185-188`; `tools/registry-work-order-harvest.ts:199-209,344`; `scheduler/work-orders.ts:133`; `state/land-state.ts:61`; `state/invariants-foundation.ts:268,352-359,792-793`; `tools/registry/machinery.ts` (no rockTrap writer); `input-schema-fallbacks.json` (no rockTrap key). Runtime seeded probe unavailable, see folder README. [[lat.md/tool-catalog#Machinery and labor]]
