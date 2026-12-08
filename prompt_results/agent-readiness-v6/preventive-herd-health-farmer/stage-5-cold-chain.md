# Stage 5 - Cold chain

The vaccine fridge warms during power outages, and accumulated excursions reduce vaccine efficacy.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `manage_herd_work action=status` reports `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy` (`src/farmbench/tools/registry/herd-work.ts:223-237`). |
| Reachable | Pass | Herd-work seam is optional; status synthesizes an empty shape when absent (`src/farmbench/engine/herd-work.ts:105-116`). |
| Executed | Pass | `advanceHerdWorkNight` runs from the Night labor pass (`src/farmbench/engine/labor-system.ts:513`). |
| Effective | Partial | Outage warms the fridge and increments excursions (`herd-work.ts:560-581`); no seam is materialized on a powered farm (`:592-594`). |
| Observable | Pass | Fridge alert above the excursion threshold (`herd-work.ts:632-641`). |
| Settled | Pass | Fridge temp bounded 0..40 and excursions >= 0 (`invariants-extra.ts:949-955`). |
| Repeatable | Pass | Deterministic per-day weather noise (`herd-work.ts:567`). |

## Trace

- Tool/schema: `manage_herd_work` (`herd-work.ts:88`).
- Handler: `advanceHerdWorkNight` (`src/farmbench/engine/herd-work.ts:584`) -> `checkVaccineFridge`
  (`:560`).
- Engine mutation: `fridgeTempC` and `fridgeExcursions` (`:574-578`).
- Scheduler/Night caller: `runNightDomainPasses` -> `advanceHerdWorkNight`
  (`labor-system.ts:513`); confirmed live via `createLaborSystem`.
- Persisted state/invariants: `HerdWorkState` (`herd-work.ts:75-82`).
- Observation/alert: `herdWorkAlerts` (`:600`) -> `observe-views.ts:3424`.
- Ledger/NAV: none (the fridge itself posts no cost).
- Source symbols: `advanceHerdWorkNight` `src/farmbench/engine/herd-work.ts:584`,
  `vaccineEfficacy` `src/farmbench/engine/vaccine-efficacy.ts:6`.
- Evidence class: source-verified.

## Findings

- **PHH-C (Low)** - a powered farm with no herd-work seam never materializes the fridge, so
  `herdWorkFor` reports `fridgeExcursions: 0` and efficacy 1.0 even though nothing was tracked
  (PHH-8). Recovery: the first outage or mustered session creates the seam.
- Cold-chain efficacy gates the moment of vaccination (`herd-health-programme.ts:333-355`,
  `animal-care.ts:598-623`) but is not passed to the disease tick (PHH-B).
- **NEW-02 (Medium, enhancement pass)** - "recovery after power returns" is only half true:
  temperature returns to band, but `fridgeExcursions` is monotonic (`herd-work.ts:577`) and there is
  no service/restock/reset action, so 10 cumulative excursion-nights permanently pin efficacy at 0
  (`vaccine-efficacy.ts:7-8`). See [findings-and-fixes.md](findings-and-fixes.md#new-02).
