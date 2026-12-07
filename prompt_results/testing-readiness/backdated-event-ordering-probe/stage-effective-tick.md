# Stage: effective tick and late-but-honest notice

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | `claim_disaster_aid` takes `lossDay` and `reportedDay`. |
| Reachable | Yes (source-verified) | Same registry entry as the filing. |
| Executed | Not runtime-probed | - |
| Effective | Partially | Eligibility uses the event at `lossDay`; notice uses caller `reportedDay`. |
| Observable/recoverable | Yes | `LATE_NOTICE` → `DEADLINE_PASSED`; `UNLINKED_EVENT` → `VALIDATION_ERROR`. |
| Settled/durable | Yes | On `OK`, pool, recovery key and scheduled payment persist. |
| Repeatable/economical | Yes | Deterministic. |

## Per-stage trace

- **Effective tick (works):** [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]] line 365 calls
  `disasterEventActiveOnDay(state, input.eventId, input.lossDay)`; the rate is `acres × DISASTER_AID_RATES_CENTS[kind]`
  (lines 482-484). The loss day is the filing's persisted `filing.lossDay`, not the claim day: the claim tool sets
  `verifiedLossDay = filing?.lossDay ?? lossDay`
  ([[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] line 136) and the engine rejects a
  mismatching caller loss day as `INVALID_LOSS` (lines 420-432).
- **Late but honest (partially works):** the notice test is `claimNoticeMet(lossDay, reportedDay, 30)` (lines 374-384).
  A loss reported 20 days late, inside the window, still evaluates once and pays.
- **Notice clock is caller-controlled (gap):** `reportedDay` comes straight from the tool argument, defaulting to
  `state.clock.day` (registry line 112). Nothing compares it to `state.clock.day`, to the filing time, or to a
  persisted report date, and `claimNoticeMet` only checks `reportedDay >= lossDay`. A caller who files after the
  window can pass `reportedDay = lossDay + 1` and skip `LATE_NOTICE`. The filing tool never records when it was
  filed, so the claim has no state-backed truth to check against.
- **Cross-year late filing (gap):** [[src/farmbench/engine/disaster-aid.ts#eventCoversLossDay]] always looks up the
  event with `state.clock.yearIndex` (line 152 → `disasterEventActiveOnDay`). After a year rollover, a loss from the
  prior year (e.g. day 355 reported on day 10 of the next year, still inside 30 days) cannot be filed or claimed:
  the event is no longer found and the call returns `UNLINKED_EVENT`. This defeats the "late but honest" objective
  for the exact year-boundary case the probe targets.
- **Persisted state/invariants:** the scheduled `grant_payment` item from a successful claim is not validated by
  [[src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems]] (it only special-cases `contractor_booking`
  and `input_delivery`).
- **Ledger/NAV:** receivable posted at claim; cash at settlement. `dueDay` is `min(365, reportedDay + 45)`
  (line 507 / registry lines 266-268), so a claim late in the year is paid on day 365 rather than after the full
  45-day lag, and `dueYearIndex` never advances.
