# Verification - manure lagoon (`lagoon`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset (`src/farmbench`)
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days
- Runtime: **not re-probed** (no `bun test`, no check chain, no model provider,
  no dispatcher probe, no lat CLI)

## What was verified

Read `lat.md/environmental-systems.md` and the manure-related sections of
`compliance-trade`, `finance-night`, `scoring`, `tool-catalog`, `tool-domains`,
`crops`, `land-water`, `livestock-systems`, `nutrient-herd-detail`, then traced
source.

Source files read in full or in the relevant range:

- `engine/manure-storage.ts` (full)
- `engine/manure-management.ts` (full)
- `engine/finance-system.ts` (full)
- `engine/manure-application.ts` (full)
- `engine/waste-system.ts` (key ranges)
- `engine/soil-amendments.ts` (apply path)
- `engine/compliance.ts` (MMP/construction-review range)
- `engine/state/manure-invariants.ts`, `state/invariants-extra.ts`
- `engine/scoring-nav-helpers.ts`, `engine/scoring.ts`
- `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`
- `engine/finance/structure-wear-night.ts`
- `tools/registry/manure.ts`, `manure-storage.ts`, `compliance.ts`,
  `operations.ts`, `finance-filings.ts`, `field-work.ts`
- `tools/registry.ts`, `tools/registry-types.ts`,
  `tools/input-schema-fallbacks.ts` and `.json`

## Query patterns used

`rg` is not installed here, so content search used the built-in grep tool and,
where a JSON record exceeded the tool limit, `grep -rn --include='*.ts'` in bash.

Patterns: `MANURE_STORAGE_KINDS|WASTE_DUTY_REGULATIONS|MANURE_PROFILE_BANDS|MAX_MANURE_FACILITIES|CONSTRUCTION_REVIEW_AU_THRESHOLD|pollutionRiderPremiumCents|pollutionLiabilityCents|manureStorageSafe|manureReconciliation|mmpCadenceView|manureAlerts|daysToFull|mmpOverduePenaltyCents|advanceManureStorageNight`,
`manureManagementPlan|lastAnnualFeePaidYearIndex|MMP_PENALTY_PREFIX`,
`manureApplicationRecords`, `conditionPct`, `manureKg`,
`recordConstructionReview|CONSTRUCTION_REVIEW_*|MANURE_OVERFLOW|noticeEnablingTool`,
`sweepMmpDeadlines`, `manureStorageAnimalUnits`.

## Prompt premise checked against source

| Premise | Current source |
| --- | --- |
| Lagoon 18,000c overflow fine | Confirmed (`MANURE_STORAGE_KINDS.lagoon`) |
| 0.8c/kg capacity | Registration cost in `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, not a kind field |
| `WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` load `lagoon` | Stale (LAG-10) |
| Largest overflow fine is state-derived | Confirmed: `MANURE_STORAGE_KINDS[facility.kind].overflowFineCents` |
| Construction review at 1,000 AU applies | Confirmed for the filed design capacity; herd-driven capacity is missed (LAG-01/LAG-02) |
| `manureStorageSafe`/`manureReconciliation` have no production callers | Stale: both have live callers |
| M-04 no field-scout facility read | Stale: `field-work.ts:954-966` publishes it |
| M-05 hardcoded storage caps | Stale: invariants import the constants |

## Evidence-class summary

| Class | Use |
| --- | --- |
| source-verified | Every material claim and all findings |
| committed-artifact | None relied on |
| runtime-probed | None |
| historical | Only the prompt's dated audit notes, each re-checked |

## What could not be verified

- A fixed-seed 365-day run reaching a terminal state without harness faults.
- Entity profitability or a second-season mass/due-date persistence.
- Any dispatcher success path.

## Verdict

Partially functional. 1 Critical, 0 High, 6 Medium, 3 Low.
