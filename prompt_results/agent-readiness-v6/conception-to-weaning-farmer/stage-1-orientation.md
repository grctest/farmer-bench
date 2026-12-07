# Stage 1 — Orientation

Discover species, age, condition, health, breeding status, gestation day,
calving risk and neonatal state.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `get_herd_status`, `manage_livestock action=inspect`, `growth_curve`, `reserves`, `get_observation`. |
| Reachable | Livestock tools unlock only after ownership (active livestock domain). |
| Executed | Read-only handlers over `state.livestock`. |
| Effective | `colostrumStatus` (livestock-nutrition.ts:351), `damSideDystociaRisk` (care.ts:794) surfaced at foundation.ts:359-364. |
| Observable/recoverable | calving-due view at foundation.ts:679-691 with `forecastOnly`. |
| Settled/durable | Read-only. |
| Repeatable/economical | Read-only. |

## Per-stage trace

- **Tool/schema:** `get_herd_status`, `manage_livestock {action: 'inspect'}`,
  `growth_curve`, `reserves`, `get_observation`.
- **Registration/availability:** `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`,
  `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`.
- **Handler:** registry-livestock-husbandry.ts:1557 (`colostrum`),
  foundation.ts:359 (`dystociaRisk`), foundation.ts:668-691 (`calvingDue`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** herd state (breeding, condition, health,
  colostrum).
- **Observation/alert:** `get_observation`; due/risk alerts in observe-alerts.ts.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/care.ts#damSideDystociaRisk`.
- **Evidence class:** source-verified.

## Notes

Cohort/individual paging is bounded by herd detail level; the readout exposes
withdrawal/sale blocks through the sale-gate readouts in Stage 6.
