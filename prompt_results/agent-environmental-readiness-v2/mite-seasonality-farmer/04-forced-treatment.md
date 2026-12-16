# Stage 4 - Forced treatment

## What works (source-verified)

- `manageBeesTreat` refuses treatment while honey is on the hive unless `force: true`; a forced treatment is accepted and the helpers `forcedTreatmentCondemnsLot` (supers on) and `forcedTreatmentStandingHit` price the consequences.
- The honey withdrawal hold blocks sale of the treated lot, and the standing hit moves community/buyer standing.
- The treatment guard read (`get_bee_treatment_guard`) tells the agent the window before acting.

## Gaps for an agent

- The standing hit is a fixed constant not displayed before the forced action; the agent learns it from the result (Low).
- The condemned lot's disposition (discard vs processing) is not offered as a choice (Low).

## Verdict

**Functional**: forced treatment really condemns lots and docks standing.
