# Stage 4 - Compliance and deadlines (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

The 1,000-AU construction-review threshold, the MMP annual fee cadence and the
late penalty are live and dated, but filing can violate a state invariant when
MMP is herd-driven (LAG-01) and the construction-review notice points at a
silently no-op tool (LAG-02).

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| AU threshold 500 | `MMP_ANIMAL_UNIT_THRESHOLD` - `engine/manure-management.ts:17`; `mmpApplicable` `:152-154` | source-verified |
| Construction permit AU 1,000 | `mmpConstructionPermitRequired` `:156-158`; `CONSTRUCTION_REVIEW_AU_THRESHOLD` `engine/compliance.ts:578`; fee 25,000c `manure-management.ts:72`/`compliance.ts:581` | source-verified |
| Initial filing 25,000c | `MMP_INITIAL_FILING_FEE_CENTS` `manure-management.ts:19`; charged `tools/registry/compliance.ts:131-136` | source-verified |
| Annual fee cadence | `manureManagementAnnualFeeCents` `:335-348`; `mmpCadenceStatus` `:160-188`; `mmpCadenceWindow` `:106-150` | source-verified |
| Night late penalty | `sweepMmpDeadlines` - `engine/compliance.ts:632-785`; caller `finance/lending-night.ts:139`; grace 30d `:569`; 10% cap 45,000c `:572-575` | source-verified |
| Night construction check | `engine/compliance.ts:714-783` | source-verified |
| Construction-review tool | `record_construction_review` - `tools/registry/finance-filings.ts:29-78` | source-verified |
| Notice mapping | `CONSTRUCTION_REVIEW_*` -> `file_report` - `observe-alerts.ts:3360-3361` | source-verified |
| `file_report` MMP path | `tools/registry/compliance.ts:485-493` -> `:63-259` | source-verified |

## Trace

- A lagoon's design capacity raises `animalUnitCapacity`; at >= 1,000 AU the
  construction-review duty applies, and at > 500 AU the MMP applies.
- Filing persists `animalUnitCapacity: status.animalUnitCapacity` (design only,
  including storage) and the anniversary day; the Night sweep reads the latest
  filing's capacity for both the late penalty and the construction-review check.
- The construction-review notice advertises `file_report`, but no
  `report_type` handles it; the real writer is `record_construction_review`.

## LAG-01 (Critical) detail

`mmpRequired` uses `effectiveAnimalUnits = max(design, herd)`
(`manure-management.ts:257-258`) while the filing stores design-only
`animalUnitCapacity` (`tools/registry/compliance.ts:174`). The invariant
requires `mmpApplicable(filing.animalUnitCapacity)`
(`state/manure-invariants.ts:214-215`). A herd-driven MMP (design <= 500 AU)
therefore writes a filing that the next invariant pass rejects with a
`TypeError`.
