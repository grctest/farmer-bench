# Vaccination roll under degraded efficacy

Covers `lat.md/compliance-trade.md#Food safety` and `lat.md/tool-catalog.md#Field and
animals` (committed-artifact) against source (source-verified).

## The roll

In `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts`, around line 331):

1. `efficacy = vaccineEfficacy(nextState)` from the persisted excursion count.
2. A seeded draw on the `health.treatment` stream, addressed by year/night/`vaccine:<herd>:<kind>`.
3. `effective = coldChainRoll < efficacy`.
4. `vaccinateHerd(...)` is called **only** when effective; otherwise no vaccination record is
   written and the herd keeps zero coverage from that dose.
5. The result reports `vaccineEfficacy` and `vaccineEffective` so the agent sees the degraded
   number rather than a binary success.

The cost of the task is still charged and the care task is still stamped: paying for a dose
that failed is a real consequence, not a refund. Withdrawal from a real vaccination is
recorded only when the vaccination happened.

## Coverage is derived

`vaccinationCoverageFor` counts live, unexpired, effective doses from records. There is no
persisted "covered" boolean an agent could set, so a claimed coverage without a record
cannot be represented in state at all.

## Observed outcome

A failed roll yields no record, no coverage and no withdrawal; the diagnostic reports
`vaccineEffective: false`.
