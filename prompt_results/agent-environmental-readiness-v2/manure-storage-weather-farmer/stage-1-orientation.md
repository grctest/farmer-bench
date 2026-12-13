# Stage 1 - Orientation

Does status expose design capacity, freeboard, fill fraction, MMP cadence and turn-due state?

## Public surface

| Tool / read | Location | Phase |
| --- | --- | --- |
| `manage_manure action=status` | `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` (order 19.1) | `M/A/E` |
| Observation `manureReadiness` | `src/farmbench/engine/observe.ts#manureReadinessObservation` | every round |
| `get_mmp_status` / `get_manure_applications` | `registry/manure.ts` / `registry/observe.ts` | `*` |
| `manureAlerts` | `src/farmbench/engine/manure-storage.ts#manureAlerts` | observation tail |

## What the design docs promise

`lat.md/environmental-systems.md#Manure storage and valorization`: the optional seam tracks
physical fill volume, export and on-farm composting; `manureAlerts` surfaces reconciliation,
freeboard, MMP cadence and turn-due state. `lat.md/environmental-systems.md#Manure
management`: MMP status is the AU/permit authority.

## Source trace

- `status` returns `dailyGenerationKg` (calibrated per-head) and `nightFillKg` (herd-pool
  delta) with explicit estimator labels, per facility `capacityKg`, `levelKg`, `fillFraction`,
  `freeboardKg`, `daysToFull`; windrows (`feedstockKg`, `turnCount`, `temperatureC`,
  `cured`); haul counts and limits; `mmpCadence` (`mmpCadenceView`); `turnDue` ids; and
  `alerts` as **ids only**.
- `manureReadinessObservation` publishes MMP due/overdue/penalty, storage fill percent and
  days-to-full with enabling tools, application records and the storage/application tools.
- `manureAlerts` emits near-capacity (>=80% or <=7 days), freeboard, reconciliation, MMP
  overdue, cured-windrow and turn-due alerts with enabling tools.
- `daysToFull` allocates the daily fill by headroom share, matching the Night split.

## What works

- Capacity, level, fill fraction, freeboard and days-to-full are state-derived and match the
  Night allocation.
- MMP cadence is live: due/overdue/unpaid years and the penalty quote are computed from
  persisted plan filings and posted penalty markers (`mmpCadenceView`).
- Turn-due is exposed both as ids and in the observation alerts.
- The two generation figures are published side by side with their bases (resolved).

## What is broken or missing for an AI agent

1. **Status returns alert ids only (Medium).** `alerts: alerts.map(a => a.id)` gives the
   agent `manure:full:<id>` strings without messages or enabling tools, while the
   observation carries the full alerts. The prompt's caveat names this.
2. **Mass ledger and variances are not exposed (Low).** `massLedger` (filled/applied/hauled/
   windrowFeed/clampLoss) and `extendedSystems.manureVariances` are persisted but absent from
   status, so the agent cannot reconcile mass or see whether a variance is active.
3. **Facility condition is not shown (Low).** `conditionPct` is persisted (and prices NAV)
   but never displayed, and nothing ever wears it.
4. **Reconciliation alert is permanent noise (Low).** It fires whenever `fillKg > 0` and
   `storageKg > 0`, which is nearly every day after generation.
5. **Overflow fine is invisible until it posts (Low).** Status shows fill but not the
   published overflow fine per kind (`MANURE_STORAGE_KINDS[kind].overflowFineCents`).

## How to fix

- Return alert objects (id, message, severity, enablingTool) or at least map ids to messages in `status`.
- Publish `massLedger`, `manureVariances` and `conditionPct` in status.
- Only fire the reconciliation alert when the delta exceeds a tolerance.
- Show the overflow fine schedule with the fill row.
