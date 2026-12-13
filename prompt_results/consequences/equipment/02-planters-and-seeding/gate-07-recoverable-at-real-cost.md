# Gate 7 — Recoverable at real cost

**Gate verdict: PARTIAL.** Calibration, repair, parts, replant and replacement are
priced and once-guarded; cleaning and seed remediation are unreachable; service
is an underpriced full heal.

## Recovery comparison (source-verified)

| Recovery | Tool | Cost | Bounded gain | Once guard |
|---|---|---|---|---|
| Recalibrate planter | `calibrate_equipment {kind:'planter'}` | 1 worker hour (owner default unpriced) | clears the 12% error | stamp overwrite |
| Repair planter | `repair_machine` | `machineRepairQuote` (dealer) or half + stocked part (yard) | caller gain, capped 100 | `repairLedgerOnceKey` |
| Shop repair | `manage_shop` | parts + bay hours | real `repairMachine` on completion | job record |
| Routine service | `schedule_maintenance` / automatic | `2% value + 12,000c` | **100 − condition** | clock reset only |
| Replant | `plant_field {replant:true}` | seed + fuel + wear + new order | new stand | new work-order id |
| Seed remediation | `SEED_REMEDIATION_COST_CENTS = 15_000` | **no caller** | would clear contamination | none |
| Clean planter | `clean_implement` | 2,500c | **tool not registered** | none |
| Replacement | `buy_machine`/`lease_machine` | catalog price / lease | new asset | duplicate-equipment check |
| Custom planting | `hire_contractor` | pool rate | parallel capacity | booking window |

## Bypass check

- **P2-06 (shared F1):** service restores condition 100 and clears
  `outOfService`/`readyTick` for a flat fee, bypassing repair downtime and
  proportional cost.
- **P2-03:** cancelling an active plant order does not reverse the seed
  consumption or the seed expense; the seed is gone and no stand exists.
- Replanting cannot mint seed: it consumes inventory through the same gate.
- Repair cannot double-heal: the once-key binds machine, job, prior condition and
  gain; replay returns `ALREADY_SETTLED`.

## Evidence

Source-verified. Cash/condition deltas are integer cents/points.
