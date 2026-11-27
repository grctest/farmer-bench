# Stage 04 — Compliance and deadlines — manure stockpile

Gate classification: **Partial (F-01, F-04)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_LATE_PENALTY_PCT = 0.1` | `manure-management.ts:11`, `compliance.ts:502` |
| source-verified: winter ban windows and setback minima apply to field spreading | `manure-application.ts:142-160`, `:527-546` |
| source-verified: violations fined probabilistically | `finance/compliance-night.ts:17-120`, `compliance.ts:764-766` |
| source-verified/absent: no stockpile-bound deadline tool or state | grep of `tools/registry` shows only generic `file_report`, `get_mmp_status`, `get_waste_status` |

## Full implementation trace

Public tool/action: `file_report report_type:mmp`, `get_mmp_status`, `apply_manure`, `get_waste_status`, `collect_waste`.

Schema/registration: registered once each; specific rejection codes.

Availability: MMP filing ≥500 effective AU; waste collection by caller supplied `collectionDay`.

Handler → engine mutation: MMP filing charges 25,000¢, winter/setback breaches record violations and scale nutrients, `collect_waste` stamps last pickup day.

Scheduler/Night: `sweepMmpDeadlines` (`lending-night.ts:124`), `advanceWasteNightTick` (`lending-night.ts:166`), `advanceWasteInspectionNight` (`automation.ts:262`), inspection lottery in finance Night.

Observation/alert: `get_mmp_status` reports dues; `apply_manure` returns warnings; `buildObservation` publishes neither.

Ledger/NAV/settlement: fines/postings balanced.

Invariants: plan/violation shape validated.

Evidence class: source-verified; no runtime probe.

## Conclusion

Deadlines exist at the farm level (MMP, waste collection) and reach cash, but nothing in those deadlines is keyed to a stockpile entity. A stockpile is subject only to the generic, advisory application rules when it is field-spread.
