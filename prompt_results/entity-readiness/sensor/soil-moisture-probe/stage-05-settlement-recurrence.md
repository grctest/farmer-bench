# Stage 5 - Settlement and recurrence

`settleVariableIrrigation` posts zone water and energy once, persists through
the tick and year boundary, and survives NAV and invariants.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Settlement authority | `settleVariableIrrigation(field, appliedMm)` | source-verified `src/farmbench/engine/variable-irrigation.ts:100-124` |
| Settlement caller | irrigation completion in water rights | source-verified `src/farmbench/engine/water-rights.ts:1835`
| Zone rows | per-zone effective mm and soil water | source-verified `water-rights.ts:1901-1925`, `variable-irrigation.ts:100-124` |
| Water event | `IRR-<orderId>` with volume, kWh and cost | source-verified `water-rights.ts:1884-1899` |
| Right usage | `usedMl` incremented by pumped volume | source-verified `water-rights.ts:1878-1883` |
| Cash | utilities debit / cash credit, once per order completion | source-verified `water-rights.ts:2017-2034` |
| Cash update | `withNotice.finance.cashCents - costCents` instead of the ledger balance | source-verified `water-rights.ts:2030-2033` |
| Event cap | bounded irrigation-event history | source-verified `water-rights.ts:94`, `:1892-1898`
| NAV | sensors count once; water rights residual once | source-verified `src/farmbench/engine/scoring.ts:385-405`, `:417-436`, `:849-851` |
| Invariants | sensor drift in the unit interval is validated | source-verified `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:103` |

## Trace

Order completion -> pumped volume, energy and cost from the right, well and
acres -> `settleVariableIrrigation` distributes effective mm per zone -> soil
water raised, right usage incremented, irrigation event appended -> utility cost
posted to the ledger once per completed order -> field/zone/water state persisted.

## Gates

- Exposed: **pass** - reached through the work order.
- Reachable: **pass**.
- Executed: **pass** - one event and one ledger post per completed order.
- Effective: **pass** - the sensor-advised mm is the applied mm; settlement reads
  persisted soil water, not the caller's moisture.
- Observable: **pass** - the event and notices disclose volume, energy, cost and
  waste.
- Durable: **pass** - event history is capped but persisted; the year boundary
  does not reset the lot or sensor.
- Repeatable: **pass** with a Low drift (SMP-05): the cash field is decremented
  directly rather than read from the posted ledger balance.
