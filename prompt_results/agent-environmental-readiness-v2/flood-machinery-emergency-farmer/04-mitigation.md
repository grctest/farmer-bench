# Stage 4 — Mitigation

Question: can the agent move machines and sandbag stores, and does it mutate state?

## What works

- **source-verified** `src/farmbench/engine/emergency-response.ts#respondToIncident` charges
  each playbook action to `repairs`/`cash` once per incident (`incidentResponseOnceKey`),
  rejects repeats and insufficient cash, charges 1.5× after escalation, and appends the action
  to the persisted incident record.
- **source-verified** the flood playbook's `sandbag` action sets `floodProtected: true` with
  `floodProtectedThroughDay`/`floodProtectedYearIndex` on target structures
  (`emergency-response.ts:268-275`), and `applyFloodAssetExposure` halves cold-store exposure
  when protected (`COLD_STORE_FLOOD_PROTECTION_FACTOR` 0.5).
- **source-verified** `move_machinery` and `pump` are priced incident actions; containment is
  all-or-nothing over the playbook's action list.

## Gaps

- **source-verified** `move_machinery` is a bookkeeping action: it does not change any
  machine's field location or `floodSafe` flag, so paying for it does not actually protect a
  machine from `applyFloodAssetExposure` (which iterates every machine).
- Protection is one day (`throughDay` = current day window); a multi-night flood outlasts it.
- Only `coldStore` structures get a protection discount; ordinary sheds get none.

## Fix

- `src/farmbench/engine/emergency-response.ts`: have `move_machinery` stamp
  `floodProtectedThroughDay` on machines (the same fields already exist on machine state) and
  make `applyFloodAssetExposure` honour it.
- Extend protection past the incident's deadline, not one day.
