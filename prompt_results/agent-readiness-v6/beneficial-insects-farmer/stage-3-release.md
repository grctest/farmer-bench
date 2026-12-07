# Stage 3 - Release

Release beneficials on a field or under cover, paying cash and recording a bounded dated release.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `release_beneficials` at order 24.6; `manage_greenhouse` at 110.1. |
| Reachable | Pass | Field release requires a planted, compatible crop and cash; greenhouse requires an enabled climate seam. |
| Executed | Pass | Both handlers call the same `releaseBeneficials` engine function; greenhouse then appends its own dated counter. |
| Effective | Partial | Release records and suppression exist, but a supplied inventory lot is consumed while the full cash cost is still posted. |
| Observable/recoverable | Pass | Duplicate same-day release, incompatible crop, cap and insufficient cash return specific codes; greenhouse points at `enable`. |
| Settled/durable | Pass | Ledger cash is recomputed; releases persist and expire by year/day. |
| Repeatable/economical | Partial | Repeats are capped; the prepaid-lot double charge is a real cost leak. |

## Trace

- **Tool/schema:** `release_beneficials` (`M/A/E`, `field_work`) reads `fieldId`/`field_id`, `beneficialId`/`beneficial_id`, optional `lotId`/`lot_id` (`src/farmbench/tools/registry/field-work.ts:1704-1738`). `manage_greenhouse action=beneficials` reads `fieldId`, `beneficialId`/`beneficial`/`beneficial_id`, optional `lotId` (`src/farmbench/tools/registry/greenhouse.ts:127-201`).
- **Registration/availability:** field release is a normal field-work entry; greenhouse is a single action-dispatch entry. Greenhouse requires `field.cropStand` and an enabled `greenhouseClimate` seam (`greenhouse.ts:133-168`).
- **Handler:** field handler rejects unknown product, duplicate same-day release, then calls `releaseBeneficials` (`field-work.ts:1712-1738`). Greenhouse handler performs the same product/crop/climate/duplicate/cap checks, calls `releaseBeneficials`, then `releaseGreenhouseBeneficials` (`greenhouse.ts:136-212`).
- **Engine mutation:** `releaseBeneficials` rejects unknown field/product, no crop, incompatible beneficial, active cap (6), missing explicit lot, insufficient lot quantity and insufficient cash. It builds a release with `untilDay = min(365, day + persistenceDays)`, posts `crop_protection`/cash, optionally decrements one lot unit, and stores `[...active, release]` (`src/farmbench/engine/beneficials.ts:133-221`).
- **Scheduler/Night caller:** `advanceGreenhouseNight` recomputes active greenhouse records each Night (`src/farmbench/engine/greenhouse-climate.ts:390-471`); the field releases are read directly by the clock.
- **Persisted state/invariants:** `field.beneficials`, `greenhouseClimate.beneficialReleaseRecords`, `beneficialReleases`; invariants bound greenhouse releases to 6 (`src/farmbench/engine/state/invariants-extra.ts:1027-1033`).
- **Observation/alert:** active release view; greenhouse sticky-card alert (`greenhouse-climate.ts:704-706`).
- **Ledger/NAV:** `crop_protection` debit and cash credit; cash from `accountBalanceCents` (`beneficials.ts:189-219`). The lot decrement has no offsetting ledger credit.
- **Source symbol:** `src/farmbench/engine/beneficials.ts#releaseBeneficials`; `src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials`.
- **Evidence class:** source-verified.

## Stage result

Release is reachable and durable. A prepaid beneficial lot is consumed but does not reduce the cash charge (IC-61-1).
