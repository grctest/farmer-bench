# Stage 7 - Standing

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Drift deposition | `driftDepositionFactor` (`src/farmbench/engine/weather.ts:1624`), consumed at `crop-operations.ts:1040` and in advisory reads (`observe-views.ts:704`) |
| Complaint risk | `driftComplaintRisk` (`src/farmbench/engine/community.ts:789`), read in field-work (`field-work.ts:392`), community read, observation |
| Complaint recording | `recordNeighbourComplaint` (`community.ts:650-682`), `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:342`), called at `crop-operations.ts:1242` and from the spray-ticket path (`spray-ticket-terms.ts:324`) |
| Standing | `adjustNeighbourStanding` (`community.ts:570-648`), mirrored to community reputation |
| Night enforcement | `inspectionLotteryNight` (`src/farmbench/engine/finance/compliance-night.ts:18`), called from `finance-system.ts:187` |
| Fines | compliance violation fines in the inspection path, posted to the ledger |
| Observations | neighbour standing/complaints and market standing in `buildObservation` |

## Traced behavior

- Drift deposition is computed from weather, field geometry and buffer, so a
  cleaner (buffer-met, low-wind) application deposits less.
- Complaints are recorded via `recordNeighbourComplaint` once per event with a
  dated detail; the neighbour's `complaints` counter increments and standing
  drops by the kind's delta (`community.ts:650-682`).
- Violations from label cuts are recorded by `recordViolation` with kinds mapped
  from the label reason (`work-order-label-checks.ts:18-48`).
- `inspectionLotteryNight` runs once per Night and prices violations into
  fines; the same violation is not re-fined because the lottery key is the
  violation id (`compliance-night.ts:18-...`).
- Mitigation (buffer, wind window, pollinator notice, clean sprayer) changes
  future drift/standing because risk is recomputed from current state.

## Duplicate check

Complaint ids and violation ids are order/date-keyed; re-running the same
spray completion does not append a second complaint for the same event (the
completion runs once per work order).

## Stage verdict

**Fully functional (source-verified).** Drift, complaints, standing and Night
enforcement are one chain with no duplicate posting found.
