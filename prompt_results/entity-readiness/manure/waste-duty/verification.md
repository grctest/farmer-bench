# Verification - waste duty

## Fixed evidence setup

- Seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**: no dispatcher probe, no test suite, no check chain, no live model provider (no operator authorization in this batch).

## Verified (source-verified)

- 11 duty kinds and the 500c base penalty (`src/farmbench/engine/waste-system.ts:44`, `91-103`).
- Per-duty costs are charged to cash (`waste-system.ts:109-197`; `src/farmbench/tools/registry/operations.ts:225-230`, `363-377`).
- Weekly cadence, 24/72 h dead-stock window and 14-day notice (`waste-system.ts:41`, `47`, `72-74`, `396-420`).
- Night pass is called from `src/farmbench/engine/finance/lending-night.ts:171`.
- Inspection outcome is called from `src/farmbench/engine/automation.ts:447` and the Night pass (`waste-system.ts:683`).
- The Night spill loop can post up to 50,000c per spill-year with an once key, but the rider cap is subtracted in full on each computation and never consumed (`waste-system.ts:299-333`, `519-585`, `902-947`).
- The dead-stock check uses the 0.5 midpoint (`waste-system.ts:662`) while the husbandry path derives real severity (`src/farmbench/engine/livestock-husbandry.ts:1502`, `1581`).
- The Night pass posts fines directly while automation uses `payOrAccrue` (`waste-system.ts:533-555`, `602-619`; `automation.ts:455-472`).
- `manureStorageSafe` and `manureReconciliation` have production callers (`src/farmbench/engine/manure-storage.ts:567`, `713`, `1199`, `1214`; `src/farmbench/tools/registry/manure.ts:623`; `src/farmbench/tools/registry/manure-storage.ts:135`).
- `apply_manure` mutates field nutrients under state-derived gates and models no machinery/labour/cost (`src/farmbench/tools/registry/manure.ts:326-490`, `840-852`).

## Not verified

- Runtime behaviour of collection, spill, rider or inspection.
- Economic return of the duty programme.
- Second-season persistence.

## Queries used

- `grep` over `src/farmbench` for: `wasteInspectionOutcome`, `collect_waste`, `contain_spill`, `get_waste_status`, `manureStorageSafe`, `manureReconciliation`, `deadStockConditionSeverity`, `deadStockDeadlineHours`, `pollutionRider`, `POLLUTION_RIDER`, `payOrAccrue`, `WASTE_DUTY_REGULATIONS`, `wasteLiabilityStamp`.
- Direct reads of `waste-system.ts`, `tools/registry/operations.ts`, `automation.ts`, `manure-storage.ts`, `tools/registry/manure.ts`, `lending-night.ts`, `livestock-husbandry.ts`.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | WD-01..WD-06 and the provenance half of WD-07 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

WD-07's economic claim is **needs-runtime**. The prompt's "`manureStorageSafe`/`manureReconciliation` appear to have no production callers" is **stale** (both are called in production paths).
