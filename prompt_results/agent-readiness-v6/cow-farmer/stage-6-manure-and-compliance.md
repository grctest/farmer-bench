# Stage 6 — Manure and compliance

**Question:** Do MMP status, field application, storage/compost and waste duties reconcile nutrient units, facility volume, winter/setback gates, alerts and Night fees?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `manureManagementStatus`, annual fee and cadence | `src/farmbench/engine/manure-management.ts#manureManagementStatus` line 107, `#manureManagementAnnualFeeCents` line 219; `MMP_ANIMAL_UNIT_THRESHOLD = 500` | source-verified | Pass |
| Winter-ban and setback checks are engine-derived | `engine/manure-application.ts#manureWinterSpreadAssessment` line 205, `#manureSetbackCheck` line 630 | source-verified | Pass |
| Storage/compost paths and Night advance | `engine/manure-storage.ts#advanceManureStorageNight` line 444; `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60` | source-verified | Pass |
| Tool registries are distinct | `src/farmbench/tools/registry/manure.ts#manureToolEntries` line 730; `registry/manure-storage.ts#manureStorageToolEntries` line 27 | source-verified | Pass |
| Application records invariant-checked | `engine/state/manure-invariants.ts#assertManureApplicationRecords` line 17 | source-verified | Pass |
| MMP overdue penalty is live at Night | `mmpOverduePenaltyCents` (`manure-storage.ts:1101`) via finance Night sweeps | source-verified | Pass |

## Trace

- **Public tools:** `get_mmp_status`, `apply_manure`, `manage_manure` (register/status/haul/sell/pile/turn/apply), storage tools.
- **Handler:** application handler calls `calculateManureNutrients` (`manure-application.ts:456`) with `MANURE_NUTRIENT_UNITS`, validates profile and units (`validateManureApplicationRecordUnits` line 388), enforces winter/setback before persisting.
- **Engine mutation:** application records, storage volumes, compost windrows, haul records, fee/penalty ledger lines.
- **Night caller:** `advanceManureStorageNight` in the labor Night pass list; MMP fee sweep in finance Night (`settlementSweepsNight`).
- **Observation:** `manureAlerts` (`manure-storage.ts:919`), `mmpCadenceView` (`:1025`), `get_mmp_status`.
- **Ledger/NAV:** facility registration cost, haul/sale revenue, overdue penalties; stored manure is not a NAV asset unless sold.

## What works

The four distinct paths are implemented and separately registered: MMP filing/status, field application with winter/setback rejection, storage/compost with a real Night pass, and hauling/sale. Nutrient units are validated and invariant-checked, so an agent cannot apply a phantom nutrient load.

## What is broken or missing

A single manure liability is visible across three surfaces (`get_mmp_status`, `manage_manure status`, `manage_storage status`), with no merged view of due filings, facility fill percentage and application records. The synthetic NMP threshold enforcement is explicitly `disabled` (`manure-management.ts:81`), so a plan can be syntactically valid without enforcing nutrient limits — a disclosed product decision, not a bug. No runtime probe confirmed that an overdue MMP fee posts exactly once.

## Fix

Add a `manureReadiness` view to observation combining `mmpCadenceView`, `daysToFull` per facility and outstanding application records with enabling tools, and keep `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` disclosed in `get_mmp_status`.

## Regression scenarios

- **Positive:** an application inside the setback and outside the winter ban posts an invariant-valid record and debits the correct N/P/K units.
- **Negative:** a winter-ban application returns a specific code with `enablingTool` and no record, cash or facility mutation.
