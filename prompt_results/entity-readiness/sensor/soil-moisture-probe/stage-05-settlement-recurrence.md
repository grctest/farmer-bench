# Stage 5 — Settlement and recurrence

Irrigation completion settles per zone, charges the pumped volume to the water right and posts the
electricity expense once. The probe purchase is also counted once in NAV, but the sensor never
leaves the active set, so an expired probe keeps both its advice benefit and its NAV residual.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Completion dispatch | `crop-completion.ts:1695` → `applyIrrigateCompletion` | source-verified |
| Per-zone settlement | `settleVariableIrrigation` `variable-irrigation.ts:100-124`; applied `water-rights.ts:1749-1763` | source-verified |
| Zone settlement persisted | `withIrrigationSettlement` `variable-irrigation.ts:127-132`; `water-rights.ts:1832-1851` | source-verified |
| Right usage + event | `water-rights.ts:1792-1815` (`usedMl`, `IRR-${order.id}`) | source-verified |
| Energy expense posted once per completion | `water-rights.ts:1930-1946` (`utilities` debit / `cash` credit) | source-verified |
| Failure paths are non-destructive | burst `water-rights.ts:1616-1631`; no/expired right `1639-1665`; capacity clamp notice `1686-1707` | source-verified |
| NAV residual once | `sensorCapitalCents` `scoring.ts:234-240`, consumed `scoring.ts:609`, haircut `scoring.ts:693`/`811` | source-verified |
| Expiry not applied to `state.sensors` | `active` set true at install (`info-records.ts:49`); no code sets it false (no `active: false` for sensors in `src`); expiry only checked by `activeSensors` on `info.sensors` (`info-sensors.ts:156-169`) | source-verified |
| Re-purchase after expiry | `duplicateActiveSensor` sees expiry via `info.sensors`, so a new probe can be bought while the old `state.sensors` entry remains active | source-verified |

## Trace

- Public action: `schedule_irrigation` → work order completes → `applyIrrigateCompletion`.
- Handler: scheduler/crop-completion, not the agent.
- Engine mutation: soil water, zone settlement, right `usedMl`, irrigation event, notices.
- Scheduler/Night: completion path; drift Night also runs (`machinery-system.ts:685`).
- Persisted state/invariants: `water`, `fields`, `workOrders`, `notices`, `ledger`, `finance`.
- Observation/alert: capacity clamp, over-application, pivot uniformity, caller-input-ignored notices.
- Ledger/NAV: electricity once; sensor residual once per active record with 0.5 haircut.
- Evidence class: source-verified.

## Verdict

**Partially functional.** The water/energy settlement and NAV-once posting are real. Durability
across the device lifetime fails: expiry is not reflected in `state.sensors`, so advice and NAV
overstate the asset after `lifetimeDays` (SMP-03, Medium). No explicit once-only guard exists inside
`applyIrrigateCompletion`; it relies on the work-order status transition (Low, noted in
verification.md, not filed as a finding because no reachable double-completion path was proven).
