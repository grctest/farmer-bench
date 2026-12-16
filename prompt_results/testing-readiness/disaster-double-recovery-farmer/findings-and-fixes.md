# Findings and fixes - disaster-double-recovery farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Medium | The recovery ceiling is one-directional. `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` counts settled insurance in `disasterRecoveryPaidCents`, but `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (and the terminal settlement posting) never subtracts aid already paid for the same event/field/year. Aid can pay early (45-day lag) and the indemnity later at day 365, so the combined recovery can exceed `acres * DISASTER_AID_MAX_RATE_CENTS`. | At insurance settlement, compute prior `disaster_recovery:` aid for the policy's event/field/year and cap the indemnity at `max(0, cap - priorAid)`, or reserve the remaining cap into the aid fund when aid is paid and reconcile at settlement. Add a unit test with aid-before-indemnity ordering. |
| F2 | Low | `lat.md/events-markets.md#Event magnitude and breadth` says `eventLossCents` "caps overlapping compoundFactor at 2 and never exceeds the quoted exposure", but `src/farmbench/engine/events-breadth.ts#eventLossCents` returns up to `2x` exposure (magnitude capped at 1, compound factor up to 2). The 1.5 `EVENT_MAGNITUDE_CEILING` is also unreachable there because of `min(1, magnitude)`. | Correct the sentence to "never exceeds twice the quoted exposure", or apply `min(1, ...)` after the compound factor if the intent is a hard exposure cap; state explicitly whether magnitude above 1 should ever raise the loss. |
| F3 | Info | The aid pool is shared (`poolRemainingCents`) and per-event ceiling is `max` of the two aid rates, so a farm claiming both feed and grazing draws from one pool and one cap. This is intended but easy to misread as two independent entitlements. | Add one sentence to `lat.md/information-programs.md#Programs` describing the shared pool and per-field cap. |

## What held

- Weather damage is applied in the agronomy quality path once; claims change
  policy fields only, and a second notice in a year is `ALREADY_FILED`.
- Disaster aid checks event linkage, notice window, documents against the
  state-backed filing, loss/acres agreement and farm acreage before paying.
- The per-field/year recovery cap counts settled insurance, and the program
  pool is finite.
- `eventLossCents` bounds exposure at `2x` with a compound factor <= 2.
- The event-response score is returned as data; containment only reduces the
  future unmitigated loss, which posts once per deadline behind a once key.
