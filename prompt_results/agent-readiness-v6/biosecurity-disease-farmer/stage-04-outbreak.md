# Stage 4: Outbreak

Whether disease pressure, severity, quarantine and mortality advance from seeded infection, and whether a reported order is distinguished from a live outbreak.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_livestock action=report_disease|reportable_disease|disease_order` (`registry-livestock-followups.ts:1520-1522`). |
| Reachable | Verified | Livestock ownership; pathogen must be notifiable (`orderStandstill`, `engine/livestock-reportable.ts:208-217`). |
| Executed | Verified (symbol) | `advanceHerdDisease` at Night (`engine/livestock-tick.ts:1103-1132`); `advanceAnimalsSeir` for detailed pens (`engine/livestock-cohorts.ts:537`). |
| Effective | Partial | Natural infection rolls from density, vaccination, programme coverage and neighbour/predation pressure; caller can declare any reportable pathogen without evidence (BF-01), HPAI accepts any non-empty artifact id (NEW-01), and a new order overwrites a live one (BF-03). |
| Observable | Verified | `HERD_INFECTION`, `STANDSTILL_ORDER`, `source: live_outbreak` disclosure (`registry-livestock-followups.ts:499-501`). |
| Settled | Verified | Disease persisted on the herd; SEIR states bounded to the per-head table. |
| Repeatable | Verified | Deterministic seeded draws on the `livestock` stream. |

## Trace

- Public tool/action: `report_disease`, `disease_order`, `inspect`.
- Registration/availability: livestock domain.
- Handler: `reportDiseaseFollowup`.
- Engine mutation: `herd.disease` (`pathogen`, `severity`, `daysRemaining`, `quarantined`, zone radii), SEIR animal statuses.
- Scheduler/Night caller: `advanceHerdForTick` (disease), `advanceHerdDetail` (SEIR).
- Persisted state/invariants: `HerdDiseaseState`, bounded `individuals`.
- Observation/alert: infection and standstill notices.
- Ledger/NAV: none at ordering; mortality write-down via `livestock-value.ts`.
- Source symbol: `src/farmbench/engine/livestock-reportable.ts#orderStandstill`.
- Evidence class: source-verified.

## Verdict

Partially functional. The natural outbreak path and per-head SEIR run at Night; the reporting path trusts caller pathogen choice (except HPAI) and lets an order replace an existing one.
