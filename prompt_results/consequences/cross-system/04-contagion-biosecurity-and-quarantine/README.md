# Consequence audit 04 — contagion, biosecurity and quarantine

## Scope
Audits how infection pressure and vector/material transfer become a herd- or flock-wide event, and
how movement control, isolation, treatment, withdrawal, veterinary and food-safety gates, culling and
disposal bound it. Follows persisted disease truth, never caller attestations.

## Run identity
| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `standard` |
| Observability / detail | `full` / livestock detail `herd` (plus `individual`/`cohort` for pen-level spread) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (730 for inheritance/next-season carry-over) |

## Evidence classes
source-verified · committed-artifact · historical · **runtime-probed: none** (not re-probed).

## Overall verdict
**Partially functional (technical support); Fully functional (economic basis).**
The persisted disease gate, withdrawal clock and food-safety holds are real and shared across outlets.
Gaps remain where an outlet receives caller booleans rather than the persisted sale-gate result, and
where a hold's year-boundary survival is asserted but not provable from a single stamp.

## Enhancement pass
Verdict unchanged: Partially functional (technical support) / Fully functional (economic basis).
Counts: 2 confirmed / 2 corrected / 1 invalidated / 1 new. F1 downgraded Medium -> Low (sale gate
precedes the processor helper), F3 invalidated (no second hive product id exists), F4's
year-boundary risk unsupported, and NEW-01 added for the cash-capped evasion fine. See
`findings-and-fixes.md`.

## Technical-support result
- `HerdDiseaseState` (`pathogen`, `severity`, `daysRemaining`, `quarantined`, control/standstill radii)
  and `HealthEpisodeState` (`startedYearIndex`, `materialLotId`) persist infection truth.
- `livestockSaleGate` returns one code set for standstill, control zone, quarantine, withdrawal,
  traceability, deadstock, certificate and maturity (`livestock-sale-gate.ts:67-81`).
- `lotConsumptionBlock`/`sharedOutletLotBlock` and `apiarySaleBlocked` gate food-safety holds.
- Gaps: F2 (non-avian zone distance). F1 is now Low (processor helper drift, not an open bypass) and
  F3 was invalidated (only `honey_extracted` exists as a hive product).

## Economic result
Treatment, cull and disposal settle once (`recordTreatment` id, `processorSlotLedgerKey`,
`cullSettlementCents`, `chargeWasteDuty`); the dual-basis NAV marks condemned assets down.

## Coverage caveats
- Implementation-map docs named by the contract are absent from this checkout.
- No prior audit exists for this prompt id.
- Pen-level (cohort/individual) spread and 730-day carry-over are source-derived only.
