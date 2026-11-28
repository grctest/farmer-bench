# Stage 8 — Products and quality grading

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding HB-05 (two fee authorities).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `honey_extracted` + pollination services | `catalog/data/apiary/apiary.json`, `engine/bees.ts` | source-verified |
| Grade A ≤18.6% moisture/≥90% purity, B ≤20%/≥80%, C ≤22%; processing on residue/smoke | `engine/apiary-quality.ts:123/:650` | source-verified |
| Smoke taint onset 55 downgrades | `apiary-quality.ts:57/:73` | source-verified |
| Multipliers 1.0/0.9/0.72/0.4 from persisted state | `apiary-quality.ts:123/:650` | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=harvest/grade`; pollination offer tools.
- **Registration/availability:** harvest requires colony + grade gate; pollination requires contracts.
- **Handler:** `honeyGrade` (`:123`) / `honeyGradeFromHiveState` (`:650`) compute grade from persisted moisture/purity/residue/smoke; fee settlement uses calibrated band (HB-05).
- **Engine mutation:** honey lot with grade/multiplier; contaminated honey processed/downgraded.
- **Scheduler/Night:** settlement at Night (`ledger.ts`, `tick.ts:80`).
- **Persisted state/invariants:** lot grade; `assertApiaryContracts`.
- **Observation/alert:** grade/taint disclosures in `buildObservation`.
- **Ledger/NAV:** multiplier × catalog price at settlement; no caller grade override (pass).
- **Exact symbols:** `honeyGrade` `apiary-quality.ts:123`; `honeyGradeFromHiveState` `:650`; `smokeHoneyTaintRisk` `:73`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Grade/multiplier from persisted state (pass). Smoke taint ≥55 downgrades (pass). No caller override (pass). Two fee authorities need doc clarity (HB-05).
