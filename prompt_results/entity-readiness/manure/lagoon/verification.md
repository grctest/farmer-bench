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

## Enhancement pass

Re-checked against current source on the same fixed setup (seed 42, current ruleset, "standard
diversified farm", 365 days). Runtime **not re-probed**.

Re-verified (source-verified):

- `manure-management.ts` (full): `MMP_ANIMAL_UNIT_THRESHOLD = 500` `:17`, `mmpApplicable` `:152-154`,
  `effectiveAnimalUnits` `:257-258`, `MANURE_STORAGE_AU_PER_KG_CAPACITY = 1/25` `:38-39`.
- `manure-storage.ts` (full): kind table `:89-93`, fees `:317-323`, overflow `:577-624`,
  freeboard alert `:1143-1168`, `mmpCadenceView` `:1233-1293`, `mmpOverduePenaltyCents` `:1296-1301`.
- Filing/invariant path: `registry/compliance.ts:131-136,174`; `manure-invariants.ts:214-215,222,344-347`.
- Construction review: `compliance.ts:632-785`; `observe-alerts.ts:3360-3361`;
  `finance-filings.ts:32-76`.
- Waste duty: `waste-system.ts:86,100,110-122,634-659,1018-1055`;
  `operations.ts:199-204,329-336`.
- Wear/repair: `structure-wear-night.ts:12,33-52`; `machinery-repair.ts:437-579`.
- Herd-pool desync: `registry-livestock-sales.ts:1313-1322`; `manure-storage.ts:392-400,403-439,471-505,762-767,873-875`.

Corrected: LAG-03 re-graded to High (canonical CW-01); LAG-05's named AU authority
(`effectiveAnimalUnits` -> `animalUnitCapacity`); LAG-08 line refs and rejection code
(`UNKNOWN_STRUCTURE`). Stage corrections: stage-01 AU/kg 0.05 -> 0.04; stage-08 wear lines.

Could not be verified: any runtime path, a fixed-seed 365-day run, second-season persistence, or
entity profitability (unchanged from the original pass).

Queries used: `grep` for `manureStorageSafe|manureReconciliation|mmpOverduePenaltyCents|
mmpCadenceView|advanceManureStorageNight|pollutionLiabilityCents|pollutionRiderPremiumCents|
missedDuties|manure_storage|WASTE_DUTY_REGULATIONS|MAX_MANURE_FACILITIES|MMP_RECORD_RETENTION_YEARS|
manureKg|manureStorage`; direct reads of the files listed above.

Evidence-class summary for this pass: all corrected/new claims are **source-verified**; no
committed-artifact, runtime-probed or historical claim was added.

## What could not be verified

- A fixed-seed 365-day run reaching a terminal state without harness faults.
- Entity profitability or a second-season mass/due-date persistence.
- Any dispatcher success path.

## Verdict

Partially functional. 1 Critical, 1 High, 6 Medium, 3 Low (enhanced counts; see the Enhancement pass summary in findings-and-fixes.md).
