# Stage 5 — Settlement and recurrence (`soil_moisture_probe`)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Zone settlement | `settleVariableIrrigation` computes per-zone applied/effective mm and persists via `withIrrigationSettlement` | `engine/variable-irrigation.ts:99–134` |
| Live caller | `applyIrrigateCompletion` calls the settlement and writes field/zones | `engine/water-rights.ts:1200–1297` |
| Energy/cash once | `irrigationEnergyCostCents` with the catalog tariff carried on the right; one ledger posting | `water-rights.ts:1230–1242`; `engine/ledger.ts#postLedgerEntry` |
| Persistence | rights `usedMl`, `irrigationEvents`, field soil water survive ticks | `water-rights.ts:1243–1266` |
| NAV | sensor residual at or below purchase cost; water-right residual bucket bounded | `engine/scoring.ts:236, 242–245` |
| Invariants | `assertStateInvariants` rechecks water/ledger/field consistency | `engine/state/invariants.ts` (source-verified) |

## Complete trace

- **Tool/action**: work-order completion (scheduler/Night), not a direct sensor tool.
- **Registration/availability**: scheduling tool exposed in `field_work`; completion via scheduler work orders.
- **Execution**: applied mm clamped by right and daily well capacity; stage weight, pivot uniformity and setback efficacy scale effective water; per-zone factors applied.
- **Scheduler/Night caller**: `engine/labor-system.ts` work-order/Night systems (`advanceWaterOpsNight` live at line 699).
- **Persisted state/invariants**: irrigation events capped at `MAX_IRRIGATION_EVENTS`; zone settlements written to field and zones.
- **Observation/alert**: `get_water_status` and `get_observability` disclose remaining litres and per-zone settlement.
- **Ledger/NAV settlement**: energy cost posted once with the catalog tariff; duplicate completion guarded by work-order state.
- **Evidence limitation**: no fixed-seed 365-day probe; once-only behavior is a code-path finding.
- **Conclusion**: all applicable gates pass; recurrence and year-boundary persistence are source-derived only.
