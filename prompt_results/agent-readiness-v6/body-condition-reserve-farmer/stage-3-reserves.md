# Stage 3: Reserves — body-condition-reserve-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `manage_livestock action=reserves` + forage registrations | source-verified |
| Reachable | Feed/water inventory, cash | source-verified |
| Executed | Top-ups mutate reserve state and post cash | source-verified |
| Effective | Quality reports, freeze effects, nominal valuation live | source-verified |
| Observable | Cover days + quality in status | source-verified |
| Settled | Double-entry ledger | source-verified |
| Repeatable | Quantities safe-integer bounded | source-verified |

## Trace (source-verified)

Feed/water top-ups, quality reports (`reserveQualityReport`), freeze fractions (`waterFreezeFraction`) and nominal feed valuation (`NOMINAL_FEED_VALUE_CENTS_PER_KG`) are live and cash-posted.

## Positive path

A top-up raises cover days and survives to next Night.

## Negative / guard path

A below-cap or no-cash top-up is refused without charge.

## Exact source symbols

- `engine/livestock-reserves.ts#reserveCoverageDays#reserveQualityReport#waterFreezeFraction#NOMINAL_FEED_VALUE_CENTS_PER_KG`
- `tools/registry/foundation.ts#foundationToolEntries`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
