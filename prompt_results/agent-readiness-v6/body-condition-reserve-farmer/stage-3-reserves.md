# Stage 3: Reserves — body-condition-reserve-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`manage_livestock action=reserves`, feed and water top-ups, quality reports, freeze effects and nominal stored-feed valuation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | `manage_livestock` multi-action entry routes feed/water/reserves actions | source-verified |
| Coverage math | `reserveCoverageDays` and `reserveCoverageDaysForHerd` divide persisted reserves by per-head needs | source-verified |
| Quality | `reserveQualityReport` and `NOMINAL_FEED_VALUE_CENTS_PER_KG` value stored feed | source-verified |
| Freeze | `waterFreezeFraction` reduces available water in winter | source-verified |
| Allocation | `allocateSequentialShares` distributes feed/water deterministically | source-verified |
| Alerts | `reserveAlerts`/`nutritionShareAlerts` name `manage_livestock`/`manage_water` | source-verified |
| Ledger / NAV | Top-ups post cash once; feed value is carried in herd/reserve NAV | source-verified |
| Invariants | Livestock invariants bound reserve quantities | source-verified |

## Positive path

A top-up raises persisted feed/water, extends cover days and improves the quality report on the next read.

## Negative / guard path

A frozen water source reduces usable water; the alert now points to the real tool. No new defect at this stage.

## Exact source citations

- src/farmbench/tools/livestock/livestock.ts#livestockToolEntries
- src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays#reserveCoverageDaysForHerd#reserveQualityReport#NOMINAL_FEED_VALUE_CENTS_PER_KG#allocateSequentialShares#waterFreezeFraction

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage; prior BC-01 is closed.
