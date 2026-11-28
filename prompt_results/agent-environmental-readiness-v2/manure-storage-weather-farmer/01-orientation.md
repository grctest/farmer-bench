# Stage 1 — Orientation

`manage_manure action:status` exposes design capacity, level, days-to-full, both fill estimators and alert IDs; cadence/turn-due detail is indirect. **Works, with a detail gap.** [source-verified]

- Tool `manage_manure` (order 19.1, domain `field_work`, phase `M/A/E`) is registered via `src/farmbench/tools/registry.ts:158` from `src/farmbench/tools/registry/manure-storage.ts:27-205`. Action `status` returns `dailyGenerationKg` (`dailyManureKg`, labelled `calibrated_per_head`), `nightFillKg` (`manureReconciliation().fillKg`, labelled `herd_pool_delta`), per-facility `capacityKg/levelKg/daysToFull`, windrow state, haul count and `alerts` IDs (`manure-storage.ts:70-103`).
- `manureAlerts` publishes reconciliation, near-capacity/freeboard, MMP-overdue (with `file_report` enabling tool), cured and turn-due alerts — `src/farmbench/engine/manure-storage.ts:942-1021`; joined into observations at `src/farmbench/engine/observe-views.ts:2938`.
- Gap (F2): `status` does not return explicit numeric `fillFraction`, `freeboardKg`, MMP cadence days or `turnDue` flags — only `alerts: string[]`. The agent must cross-reference alert messages and `get_compliance_status`.
- Design intent: `lat.md/environmental-systems.md#Manure storage and valorization` says alerts surface "reconciliation, freeboard, MMP cadence and turn-due state". [committed-artifact]
