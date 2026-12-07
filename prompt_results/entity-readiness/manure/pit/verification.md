# Verification - manure pit (`pit`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset (`src/farmbench`)
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days
- Runtime: **not re-probed** (no `bun test`, no check chain, no model provider,
  no dispatcher probe, no lat CLI)

## What was verified

Read the design docs `lat.md/environmental-systems.md`, plus the manure-related
sections of `compliance-trade`, `finance-night`, `scoring`, `tool-catalog`,
`tool-domains`, `crops`, `land-water`, `livestock-systems`,
`nutrient-herd-detail`, then traced source.

Source files read in full or in the relevant range:

- `engine/manure-storage.ts` (full, 1301 lines)
- `engine/manure-management.ts` (full)
- `engine/finance-system.ts` (full)
- `engine/manure-application.ts` (full)
- `engine/waste-system.ts` (key ranges)
- `engine/soil-amendments.ts` (apply path)
- `engine/compliance.ts` (MMP/construction-review range)
- `engine/state/manure-invariants.ts`, `state/invariants-extra.ts`
- `engine/scoring-nav-helpers.ts`, `engine/scoring.ts` (NAV assembly)
- `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`
- `engine/finance/structure-wear-night.ts`
- `tools/registry/manure.ts`, `tools/registry/manure-storage.ts`,
  `tools/registry/compliance.ts`, `tools/registry/operations.ts`,
  `tools/registry/finance-filings.ts`, `tools/registry/field-work.ts`
- `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`
  and `tools/input-schema-fallbacks.json`

## Query patterns used

Because `rg` is not installed in this environment, content search used the
built-in grep tool and, where a JSON record exceeded the tool limit,
`grep -rn --include='*.ts'` in bash.

Patterns: `MANURE_STORAGE_KINDS|WASTE_DUTY_REGULATIONS|MANURE_PROFILE_BANDS|MAX_MANURE_FACILITIES|CONSTRUCTION_REVIEW_AU_THRESHOLD|pollutionRiderPremiumCents|pollutionLiabilityCents|manureStorageSafe|manureReconciliation|mmpCadenceView|manureAlerts|daysToFull|mmpOverduePenaltyCents|advanceManureStorageNight`,
`manureManagementPlan|lastAnnualFeePaidYearIndex|MMP_PENALTY_PREFIX`,
`manureApplicationRecords`, `conditionPct`, `manureKg`,
`recordConstructionReview|CONSTRUCTION_REVIEW_*|MANURE_OVERFLOW|noticeEnablingTool`,
`sweepMmpDeadlines`, `manureStorageAnimalUnits`.

## What was checked against the prompt's premise

| Premise | Current source |
| --- | --- |
| `MANURE_STORAGE_KINDS` loads `pit` with 12,000c fine and 1.2c/kg capacity | Partly stale: the fine is in the kind table; 1.2c/kg is `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` |
| `WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` load `pit` | Stale: duty-keyed and species-keyed respectively (PIT-10) |
| `MAX_MANURE_FACILITIES = 12` | Confirmed |
| `advanceManureStorageNight` live in `finance-system.ts` | Confirmed (`:53,198`) |
| `waste-system.ts#manureStorageSafe` and `manure-storage.ts#manureReconciliation` have no production callers | Stale: both have live callers |
| M-04 no field-scout read of fill/days-to-full | Stale: `field-work.ts:954-966` publishes it |
| M-05 invariant hardcodes 12/12/24 caps | Stale: invariants import the constants |
| M-06 tables do not load `pit` | Confirmed (PIT-10) |

## Evidence-class summary

| Class | Use |
| --- | --- |
| source-verified | Every material claim and all findings |
| committed-artifact | None relied on |
| runtime-probed | None |
| historical | Only the prompt's dated audit notes, each re-checked against source |

## What could not be verified

- A fixed-seed 365-day run reaching a terminal state without harness faults.
- Entity profitability or mass balance across a second season.
- Any dispatcher success path (source-derived arithmetic cannot prove a
  dispatcher path succeeds).

## Verdict

Partially functional. 1 Critical, 0 High, 6 Medium, 3 Low.
