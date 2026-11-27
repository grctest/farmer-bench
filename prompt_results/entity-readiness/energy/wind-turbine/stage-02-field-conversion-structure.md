# Stage 02 — Field conversion and structure — wind turbine site

Gate classification: **Partial (Reachability blocked in native schema; guards/ledger/NAV pass)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: crop/`energyUse` guards | `diversified-enterprises.ts#convertFieldToEnergy:558-574` |
| source-verified: capital + 10% decommission posting | `diversified-enterprises.ts:594-622` |
| source-verified: structure with 60% resale and `energyUse` seam | `diversified-enterprises.ts:623-676` |
| source-verified: 6 kW/acre and PR 0.35 stored on wind site | `diversified-enterprises.ts:633-636`, profile `:98` |
| source-verified: `technology` missing from provider schema | `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (F-01) |
| source-verified: `FIELD_HAS_CROP`/`ALREADY_CONVERTED`/`RECORD_CAP_EXCEEDED` registered | `tool-codes.ts` |

## Full implementation trace

Public tool/action: `convert_field_to_energy` (markets, M/A/E, order 131).
Schema/registration: one entry `diversification.ts:77-115`; closed generated schema; uniqueness asserted in registry. Dispatcher validation schema is broad, text-mode can pass `technology`, native cannot (F-01).
Availability: no `available`/prerequisite predicate; shown in M/A/E even before cash/cap checks; guards are handler-side and non-destructive.
Handler → engine mutation: validates technology; forwards `fieldId`, `technology`, `clock`, optional numeric `acres` to `convertFieldToEnergy`. Engine checks field existence, standing crop, prior `energyUse`, site cap, cash vs `energyConversionQuote`; on success posts `equipment`/`cash` and `losses`/`accounts_payable`, appends the site and structure, and writes `field.energyUse`.
Engine mutation: wind `capacityKw = round(acres × 6)`, `performanceRatio = 0.35`; capital = acres × 1,400,000¢; annual revenue = acres × 160,000¢; decommission = 10% of capital.
Scheduler/Night: conversion is synchronous; no work order; Night wear/outage does not create or remove a site.
Observation/alert: `get_enterprise_status` returns the new site; `profit-opportunities.ts#energy:200` names `convert_field_to_energy` with `requires: 'capital and a field'`; no settlement hint is published.
Ledger/NAV/settlement: cash −capital only; liability in `accounts_payable` reaches NAV via `scoring.ts#outstandingObligationsCents`; structure in `collectRawSums:550`.
Invariants: `assertDiversifiedState` enforces cap, field-id membership and non-negative liability; `runTick` runs the hub.
Evidence class: source-verified; no runtime probe.

## Conclusion

Conversion is idempotent and posts nothing on failure, but an opening-state native agent cannot supply `technology` (F-01). Full 40-acre wind conversion (56,000,000¢) exceeds opening cash (10,000,000¢); only staged acreage is reachable, source-verified.
