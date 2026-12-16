# Stage 2 — Transplants

**Verdict: fully functional.** Flower ids are transplant-compatible, batches are dated and capped, consumption is once-only, and the establishment bonus reaches planting.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `raise_transplants`, `plant_transplants` (`cropAnimalExpansionToolEntries`) | source-verified |
| Reachable | pass | compatible crop, greenhouse or field capacity, cash | source-verified |
| Executed | pass | `raiseTransplants` (`transplants.ts`), `useTransplantBatch`, `transplantAlerts` | source-verified |
| Effective | pass | `TRANSPORT_CROPS` includes `cut_flowers`/`sunflower_flowers` (HI-04 resolved); establishment bonus applied at planting; batch is consumed once | source-verified |
| Observable | pass | batch ready/expiry alerts (`transplantAlerts`), cell counts | source-verified |
| Settled/durable | pass | batch dating/expiry persisted; `applyCropWorkOrderCompletion` plants through a work order, not a helper | source-verified |

## Trace

- Engine: `raiseTransplants`, `TRANSPLANT_CROPS` (`transplants.ts:18`), `useTransplantBatch`, `transplantAlerts`.
- Tool: `cropAnimalExpansionToolEntries`.
- Persisted state: `extendedSystems.transplantBatches` with ready/expiry days.
- Observation: nursery card and alerts.
- Ledger/NAV: transplant cost and establishment bonus.

## Notes

The transplant path is a genuine premium input for flowers and is capped by batch cells and field capacity.
