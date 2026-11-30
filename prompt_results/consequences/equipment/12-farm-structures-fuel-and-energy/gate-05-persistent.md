# Gate 05 — Persistent

Condition, storm/flood stamps, spoilage, outage debt and damaged output survive tick,
phase and year boundaries; contamination persistence is vacuous (no such state).

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year rollover carries the full state envelope; no structure wipe located | `src/farmbench/engine/scenario.ts#buildStartingState` (opening only), year-indexed stamps throughout state |
| Registration/availability predicate | Stamps carry `yearIndex`/`lastStormDamageEventId` so a new year cannot re-charge or clear them silently | `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState` |
| Handler | Repair clears `stormDamagePct` only at full condition; partial repair keeps history | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (repair-clear rule) |
| Engine mutation | Failed-bin spoilage factor persists while bin stays failed; outage counter decrements nightly, never resets | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/power-system.ts#advancePowerNight` |
| Scheduler/Night caller | Night passes re-derive availability from persisted condition, not from transient flags | `src/farmbench/engine/power-system.ts#generatorUsable`, `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup` |
| Persisted state | Condition, stamps, spoilage, outage days, fuel reserve and damaged lots all live in state | `src/farmbench/engine/state/types.ts#FarmState` (via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`) |
| Observation/alert | Storm/flood stamps re-reported until cleared; overdue notices carry year indexes | `src/farmbench/engine/observe-views.ts#stormDamagePct`, `src/farmbench/engine/automation-assets.ts#lastMaintenanceYearIndex` |
| Recovery action | Construct restores +10 pct with idempotency stamp, preserving remaining history | `src/farmbench/engine/infrastructure-assets.ts#lastConstructWorkOrderId` |
| Buyer/disposal gate | Resale and spoilage read current persisted condition at sale time | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | NAV recomputed from persisted state each scoring; no cached pre-damage value | `src/farmbench/engine/scoring.ts#computeNav` |
| Contamination persistence | MISSING — vacuous: no fuel-contamination stamp exists to persist | MISSING |

Verdict: Partially functional
Evidence class: source-verified
