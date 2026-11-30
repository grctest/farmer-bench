# Gate 07 — Recoverable at real cost

Repair, rebuild, protection, cleanup, refuel and generator service are reachable,
bounded and charged once without erasing history, except fuel-quality restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `repair_structure`, `repair_infrastructure_asset`, `protect_flood_assets`, `refuel`, delivery, generator refuel, greenhouse service | `src/farmbench/tools/registry/machinery-repair.ts#repair_structure`, `src/farmbench/tools/registry/infrastructure.ts#protect_flood_assets`, `src/farmbench/tools/registry/greenhouse.ts#manage_greenhouse` |
| Registration/availability predicate | Repair applies to the `repair_structure` path only; construct idempotency stamp blocks double-restore | `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`, `src/farmbench/engine/infrastructure-assets.ts#lastConstructWorkOrderId` |
| Handler | Repair quotes from full-condition basis so low-condition repair cannot compound NAV | `src/farmbench/engine/machinery.ts#repairQuoteCents` (per `lat.md/machinery-labor.md`) |
| Engine mutation | Condition write bounded; construct gain fixed +10 pct; storm pct clears only at 100 | `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`, `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` |
| Scheduler/Night caller | Greenhouse fault self-clears after 7 days even without paid service (bounded auto-recovery) | `src/farmbench/engine/greenhouse-climate.ts#GREENHOUSE_FAULT_DURATION_DAYS` |
| Persisted state | Downtime days, parts delays and service costs persist on the machine/asset | `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/greenhouse-climate.ts#GREENHOUSE_SERVICE_COST_CENTS` (2,500c) |
| Observation/alert | Repair-completed notice points at resume; reserve-low points at refuel | `src/farmbench/engine/observe-alerts.ts#REPAIR_COMPLETED`, `src/farmbench/engine/observe-alerts.ts#FUEL_RESERVE_LOW` |
| Recovery action | Incident actions priced per playbook (contain 2,800c, cleanup 3,600c, generator start 1,800c) | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` |
| Buyer/disposal gate | Post-repair resale uses restored condition with remaining history (no value mint) | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Parts, labour, downtime and delivery post once; second repair claim cannot double-charge history already cleared | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Fuel-quality recovery | MISSING — no decontamination, grade-correction or tank-cleaning recovery located | MISSING |

Verdict: Partially functional
Evidence class: source-verified
