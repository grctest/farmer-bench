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

## Enhancement pass

Re-checked against current source on the same fixed setup (seed 42, current ruleset, "standard
diversified farm", 365 days). Runtime **not re-probed**.

Re-verified (source-verified):

- `manure-storage.ts` (full): kind table `:89-93`, registration `:317-390`, Night pass
  `:558-700`, compost `:856-1111`, freeboard alert `:1143-1168`, `mmpCadenceView` `:1233-1293`,
  `mmpOverduePenaltyCents` `:1296-1301`.
- `manure-management.ts` (full): `MMP_ANIMAL_UNIT_THRESHOLD` `:17`, `1/25` AU per kg `:38-39`,
  `effectiveAnimalUnits` `:257-258`.
- Filing/invariant: `registry/compliance.ts:131-136,174,192-199`; `manure-invariants.ts:214-215,222,344-347`.
- Construction review: `compliance.ts:632-785`; `observe-alerts.ts:3360-3361`; `finance-filings.ts:32-76`.
- Waste duty: `waste-system.ts:86,100,110-122,634-659,1018-1055`; `operations.ts:199-204,329-336`.
- Wear/repair: `structure-wear-night.ts:12,33-52`; `scoring-nav-helpers.ts:58-70`; `machinery-repair.ts:437-579`.
- Compost outlet gates: `registry/manure.ts:324-330,460-488,552-591` vs `manure-storage.ts:998-1051,1044`.
- Herd-pool desync: `registry-livestock-sales.ts:1313-1322`; `manure-storage.ts:392-400,403-439,471-505,762-767,873-875`.

Corrected: PIT-03 re-graded to High (canonical CW-01); PIT-05's named AU authority
(`effectiveAnimalUnits` -> `animalUnitCapacity`); PIT-08 line refs and rejection code
(`UNKNOWN_STRUCTURE`). Stage corrections: stage-05 AU authority, stage-08 wear lines, stage-04
filing-year fields.

Could not be verified: any runtime path, a fixed-seed 365-day run reaching a terminal state, or
entity profitability (unchanged from the original pass).

Queries used: `grep` for
`MANURE_STORAGE_KINDS|MANURE_FACILITY_COST|manureStorageSafe|manureReconciliation|mmpCadenceView|
mmpOverduePenaltyCents|advanceManureStorageNight|missedDuties|manure_storage|MAX_MANURE|
MMP_RECORD_RETENTION_YEARS|manureKg|manureStorage`; direct reads of the files listed above plus
`soil-amendments.json`, `input-schema-fallbacks.ts`, `registry.ts`.

Evidence-class summary for this pass: all corrected/new claims are **source-verified**; no
committed-artifact, runtime-probed or historical claim was added.

## What could not be verified

- A fixed-seed 365-day run reaching a terminal state without harness faults.
- Entity profitability or mass balance across a second season.
- Any dispatcher success path (source-derived arithmetic cannot prove a
  dispatcher path succeeds).

## Verdict

Partially functional. 1 Critical, 1 High, 6 Medium, 3 Low (enhanced counts; see the Enhancement pass summary in findings-and-fixes.md).
