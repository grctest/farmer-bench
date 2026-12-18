# Stage 13 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence classes: `source-verified` (persisted seams and settlement path), **no `runtime-probed` evidence**. No fixed-seed dispatcher run was executed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All acquisition/work/service/sale tools provider-visible. |
| Reachable | PASS | State-derived gates and enabling paths present. |
| Executed | PASS (static) | Handler → engine → Night → ledger → scoring chain identified in source. |
| Effective | PASS (static) | Every cost/outcome has a persisted field and a posting authority. |
| Observable and recoverable | PASS | Status, alerts and enabling tools published. |
| Settled and durable | PASS (static) | `postLedgerEntry` balance/once-keys, `runTick` invariants, `scoreFarmRun` NAV. |
| Repeatable and economical | NOT VERIFIED | No seed-1 or fixed-seed 365-day run executed; no second-season replay; profitability not established. |

## Complete trace (static)

| Cost / outcome | Authority | Persisted seam |
|---|---|---|
| Purchase / lease | `buy_machine` 400,000¢ / `lease_machine` 9,000¢+11 scheduled | `purchaseCostCents`, `leaseExpiryDay`, ledger |
| Diesel | `dieselQuoteCentsPerL` 120¢ + 15¢ delivery, 2%/5% bulk | `fuelTankL`, `finance.cashCents`, ledger |
| Attach / travel | `ATTACH_SWITCH_HOURS 0.5` × `SWITCH_TRAVEL_KMH 8` | work order hours/km |
| Capacity | 6.1 m width, 6 kph default, `machineWorkRateFactor` | `areaRateAcH`, `progressPct` |
| Weed pass charge | `weedPassChargeCents('hoe', acres)` | `crop_protection`/`cash` ledger |
| Weed reduction | `mechanicalSeedbankAfter` | `field.weedSeedbank` |
| Crop injury | `weedPassTimingOutcome` | `field.sprayDamage` |
| Service | `machineMaintenanceCostCents` at 100 h / 500 km | `lastServiceEngineHours`, `odometerKm`, ledger |
| Breakdown/repair | `breakdownHazard` cap 0.25 / 0.6, `machineRepairQuote` | `outOfService`, `readyTick`, `repairResumeWorkOrderIds` |
| Lay-up | `MACHINE_LAY_UP_COST_CENTS 8,500` | `laidUp`, `layUpYearIndex`, ledger |
| Resale / auction | `resaleValueAtCondition`, `auctionRealisedGrossCents` | `resaleValueCents`, `machineAuctions`, cash |
| Scoring | `scoreFarmRun` sums machine `resaleValueCents` + cash | NAV |
| Invariants | `assertStateInvariants` post-invoke + per tick | entire `FarmState` |

## Entity-specific checks

- **Persistence across the year boundary:** condition, `engineHours`, `coldExposureCount` (per year), service clocks, `weedSeedbank`, `weedResistance` and auction listing status are persisted fields read by the next tick/year; `machineLaidUpForYear` compares `layUpYearIndex` to `state.clock.yearIndex` so a prior-year lay-up does not leave a phantom slot.
- **Repeatable technical loop:** a second season can buy/lease again (after selling the first unit — `DUPLICATE_EQUIPMENT` is cleared by `sell_machine`), refuel, work, service, repair, lay up and sell; all paths are source-wired and guarded.
- **Technical support vs economic viability:** technical support is **source-proven** (all loops wired with state-derived economics). Economic viability is **not established**: no seeded run reconciled purchase/lease, diesel, attach/travel, service, breakdowns, parts, lay-up and resale against booked weed reduction/injury; the scripted reference and one seed are explicitly excluded as evidence by the prompt.
- **Known economic distortion:** RH-USED-NAV means a used entry starts with a ~123,000¢ NAV gap; this is an arithmetic finding, not a profitability measurement.

## Non-probe declaration

Per the operator instruction, the optional fixed-seed public-dispatcher probe was **skipped**. No `bun test`, no full check chain and no live model provider were run. Runtime behavior (whether a seeded 365-day row-hoe season reaches terminal state without harness faults) was **not re-probed** and is not claimed.

## Resolved since prior audit

- No stage-specific open finding; prior "not verifiable" verdict is retained for the same reason (no run), not a regression.

## Findings

None stage-specific. See the findings ledger for the three Medium and one Low open items carried from other stages.

Back to the [pack index](README.md).
