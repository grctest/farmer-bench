# Gate 05 — Persistent

Condition, failure/overdue stamps, blockage, escape liability, drift, outage debt and
damaged output survive documented boundaries; sensor-drift remediation persistence is
unresolved.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Rollover carries infrastructure, automation, sensor and energy state; no wipe located | Year-indexed stamps (`failedYearIndex`, `lastMaintenanceYearIndex`, `installedYearIndex`) |
| Registration/availability predicate | Registration year is the overdue baseline until first inspection — neglect cannot pre-date itself away | `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState` (`registeredYearIndex`) |
| Handler | Repair clears `failed` only above the 20 pct threshold; history stamps retained | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Engine mutation | Drainage blockage persists until outlet action; outage counter decrements, never resets | `src/farmbench/engine/water-operations.ts#setDrainageBlocked`, `src/farmbench/engine/power-system.ts#advancePowerNight` |
| Scheduler/Night caller | Night passes re-derive gating from persisted stamps each night | `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` |
| Persisted state | Sensor `drift` bounded by invariant each validation, never auto-cleared | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#drift` |
| Observation/alert | Due/failed notices re-fire each year until resolved | `src/farmbench/engine/infrastructure-assets.ts#lastDueNoticeYearIndex` |
| Recovery action | Construct carries work-order idempotency stamp across years | `src/farmbench/engine/infrastructure-assets.ts#lastConstructWorkOrderId` |
| Buyer/disposal gate | Resale/disposal read current persisted condition and liability | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` |
| Ledger/NAV settlement | Liabilities and maintenance debt persist to settlement across rollover | `src/farmbench/engine/scoring.ts#computeNav` |
| Drift remediation | PARTIAL — drift persists, but no recalibration path exists to resolve it (replace-only, unconfirmed) | PARTIAL |

Verdict: Partially functional
Evidence class: source-verified
