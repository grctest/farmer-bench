# 04 — Program conflict on stacked enrolment

## Scope

Stacked enrolment must be rejected as `PROGRAM_CONFLICT` where documented (CRP vs ARC/PLC/EQIP; one ecosystem claim per field-year; CRP vs ecosystem).

## Docs

- `lat.md/information-programs.md#Programs` — `programStackingConflict` enforces exclusivity; `PROGRAM_CONFLICT` result code; `crp:<parcelId>` markers.
- `lat.md/marketing-channels.md#Ecosystem markets` — `ecosystemStackingConflict` and `ecosystemEnrollmentDuplicate` guard one claim per field-year and one enrollment per program-field-year.

## Source anchors

- `src/farmbench/engine/programs.ts#programStackingConflict` (~78), `#programStackingAllowed` (~110), `#programApproved` (~29)
- `src/farmbench/engine/programs.ts#crpConservationConflict` (~265)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict` (~398), `#ecosystemEnrollmentDuplicate` (~412), `#ecosystemEnrollmentGuards` (~433)
- `src/farmbench/tools/registry/leases.ts#enroll_crp` (~2456)
- `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (~1518)
- `src/farmbench/tools/registry/advanced-systems.ts#enroll_ecosystem_market` (~2089)
- `src/farmbench/tools/registry/programs.ts#apply_grant` (order ~505)

## Runtime probe — CRP then ecosystem (rejected)

Seed `1`:

1. `buy_land crp_ready_strip_35` → `OK`, field `F-002`.
2. `file_acreage_report corn 35` → `OK`.
3. `enroll_crp {parcelId:'crp_ready_strip_35'}` → `OK`, `crp:crp_ready_strip_35` in `programsState.applications`.
4. `enroll_ecosystem_market_season {programId:'eco-carbon-cover', fieldId:'F-002', cropId:'corn', practice:'cover_crop', acres:35}` → **`PROGRAM_CONFLICT`** with `conflictsWith: 'crp:crp_ready_strip_35'`.

The documented `crpConservationConflict` guard fires on the ecosystem enrollment path.

## Runtime probe — ecosystem then CRP (accepted)

Seed `1`:

1. `buy_land crp_ready_strip_35` → `OK`, field `F-002`.
2. `file_acreage_report corn 35` → `OK`.
3. `enroll_ecosystem_market {programId:'eco-carbon-cover', fieldId:'F-002', practice:'cover_crop', acres:35, cropId:'corn'}` → **`OK`**, record `ECO-0-1-1` (status `enrolled`).
4. `enroll_crp {parcelId:'crp_ready_strip_35'}` → **`OK`** — `programsState.applications` now contains `crp:crp_ready_strip_35` while `ECO-0-1-1` remains `enrolled` on the same field-year.

**Finding:** the conflict guard is one-directional. `enroll_crp` checks only `programsState.applications` via `programStackingConflict`; it never reads `state.ecosystemMarkets.records`. The ecosystem verify/settle paths will later return `PROGRAM_CONFLICT` for the record, but the CRP enrolment and its October rental remain live, and the registry fee is already sunk.

## Runtime probe — engine stacking helpers

`programApproved` (engine-probed):

| Input | Result |
|---|---|
| eligible true, funds > 0, `stackingConflict: false` | `true` |
| eligible true, funds > 0, `stackingConflict: true` | `false` |
| eligible false | `false` |
| fundsRemainingPct 0 | `false` |

`programStackingConflict` (engine-probed): `crp:p1` vs `eqip:cov` → `true`; `crp:p1` vs `arc_plc:ARC:corn` → `true`; `crp:p1` vs `crp:p2` → `true`; `crp:p1` vs `cost_share:eqip:corn` → `false`; `programStackingAllowed(['crp:p1','arc_plc:ARC:corn'])` → `false`.

## Expected rejections also observed

- `enroll_crp` on a parcel not marked `program_eligible` → `VALIDATION_ERROR` with `rejectionCode: PARCEL_NOT_PROGRAM_ELIGIBLE` (source-verified guard).
- `enroll_crp` without a timely acreage report → `MISSING_ACREAGE_REPORT`.
- `enroll_ecosystem_market_season` without filed evidence → `FIELD_PRACTICE_INELIGIBLE` (`no_filed_practice`, `missing_practice_action`).

## Status

- Evidence class: `runtime-probed`, `source-verified`
- Outcome: **partial** — documented conflicts fire in one direction; CRP-after-ecosystem is an unguarded path (`PROGRAM_CONFLICT` not raised).
