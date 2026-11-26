# Stage 3 — Application mechanics — `lime`

`apply_lime` creates a bounded work order; on completion `applyLimeWorkOrder` consumes `t` inventory, calls `applyLime` to raise pH toward 6.8, and records an incorporation lifecycle. Surface-applied lime gets ~30% pH credit now and upgrades on a tillage pass — but the combined credit is ~50%, not the advertised "full credit".

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Work order validates soil_amendment product + `t` unit + rate ≤10 t/ac | source-verified | PASS | src/farmbench/tools/registry-work-order-lime.ts:30-60 |
| `applyLime` moves pH partway toward 6.8, capped 8.5 | source-verified | PASS | src/farmbench/engine/soil.ts#applyLime:672-681 |
| Surface lime earns 30% now; pending status set | source-verified | PASS | src/farmbench/engine/crop-operations.ts:432-441, 463-478 |
| Tillage upgrades pending → incorporated with +20% pH shift | source-verified | PASS | src/farmbench/engine/crop-operations.ts:1433-1447, 1464-1471; src/farmbench/engine/scheduler/zone-commit.ts:109-119 |
| Advertised "full credit" after incorporation is actually ~50% | source-verified | FINDING (Medium) | 0.3 shift now + 0.2 shift later vs full `min(1, rate/2)*0.3` |
| Inventory consumed and ledger posted at completion | source-verified | PASS | src/farmbench/engine/crop-operations.ts:395-461 |

## Full trace

- **Public tool/action + exact schema.** `apply_lime` with field/rate alternatives; `productId` defaults to `lime`; optional `incorporationPlanned`, machine/operator, zones.
- **Registration/availability.** Field-work, M/A/E, single provider-visible entry.
- **Handler.** `createLimeWorkOrder:21` validates rate ≤10, checks inventory `t` lots, then `maybeActivateCropWorkOrder:1928`.
- **Engine mutation.** `applyLimeWorkOrder:377` → `applyLime:672`; sets `field.lime.status` to `incorporated` or `applied_pending_incorporation`.
- **Scheduler/Night caller.** `runTick:80`; tillage completion at `crop-operations.ts:1433` upgrades pending lime; zone commit at `scheduler/zone-commit.ts:109`.
- **Persisted state/invariants.** `field.soil.ph`, `field.lime.status/appliedYearIndex/appliedDay`, inventory, ledger; `invariants-foundation.ts:72-76`.
- **Observation/alert.** `limeStaleStatus` in status/alert tools.
- **Ledger/NAV.** `fertilizer`/`inventory` posting at completion; pH quality at sale.
- **Exact source symbols.** `registry-work-order-lime.ts#createLimeWorkOrder:21`; `crop-operations.ts#applyLimeWorkOrder:377`; `soil.ts#applyLime:672`; `crop-operations.ts:1433-1471`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS (real pH mutation). Observable PASS. Settled/durable PASS. Repeatable PASS. Finding: incorporation credit shortfall.

## Stage verdict

**Partially functional** — real pH mutation and lifecycle live; incorporation credit overstated.
