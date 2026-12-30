# 11. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for field_entrance: registration, inspection
and repair costs against the field access, storage protection, housing, power or
theft loss it prevents. Repeat a second year to prove condition, due day and
failure history persist and `assertStateInvariants` holds. Report technical
support and economic viability separately.

## Verdict

**Partially functional / economically not viable.** Technical support is
partial (the loop runs but FE-01, FE-02, FE-03, FE-07 break it). Economics are
source-derived and negative: the asset has no positive service and the only
possible outcomes are a 100,000c sunk cost, a 15,000c repair bill, and a blocked
field while failed. A second year persists the asset state and invariants hold,
but the overdue clock (FE-01) carries the wrong value across the year boundary,
and a healthy entrance is charged a ~73% failure risk at its next annual due
day. No fixed-seed dispatcher probe was authorised, so no runtime numbers are
claimed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Registration cost | 100,000c | source-verified | `infrastructureRegistrationCostCents('field_entrance')` 100,000 (`infrastructure-service.ts` 69–80); tool posts it once |
| Inspection cost | 0c | source-verified | `inspect_infrastructure_asset` does not post ledger entries |
| Repair cost | 15,000c per failed repair | source-verified | registration sets `repairCostCents = round(100,000 × 0.15)` (`registry/infrastructure.ts` ~233); `repairInfrastructureAsset` posts it |
| Construct repair cost | 0c at claim (labour/fuel paid by the order) but reachability blocked | source-verified | `applyInfrastructureConstruction`; FE-02/FE-03 |
| Positive field access | none | source-verified | `infrastructureBlocksField` only blocks; a healthy/absent entrance both let work run (no gate requires an entrance to exist) |
| Storage/housing/power/theft benefit | none | source-verified | no consumer of field_entrance condition in those domains (stage 06) |
| Drainage service effect | only when the field has tile drainage and only when the entrance fails (0.8 factor) | source-verified | `drainageAssetServiceFactor`; `effectiveDrainageCoefficientMmPerDay` |
| Net economic sign | negative; rational policy is never register | source-verified (arithmetic) | cost 100,000c + 15,000c per failure vs zero positive benefit; disposal posts no cash |
| Year-1 → year-2 persistence | state fields persist; no reset | source-verified | asset stored in `extendedSystems.infrastructure.assets`; JSON-canonical and invariant checked |
| Year-2 due clock | **wrong**: overdue carries +365 after year-0 inspection | source-verified (FE-01) | `infrastructureOverdueDays` |
| `assertStateInvariants` | infrastructure domain included | source-verified | `state/invariants.ts` line 226 `{ domain: 'infrastructure', check: assertInfrastructureState }` |
| Snapshot/reload | canonical state is serialised; no non-serialisable fields | source-verified | `InfrastructureAssetState` is plain data (strings/numbers/booleans) |
| Fixed-seed 365-day run | not executed | n/a | no probe authorised |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Acquisition | `register_infrastructure_asset` → 100,000c cash → `structures` | source-verified |
| Maintenance | annual inspection (free) + Night failure risk; repair 15,000c or construct claim | source-verified |
| Benefit path | only avoidance of a self-imposed block; no positive production output | source-verified |
| Settlement | NAV carries the asset at basis × condition/100 (− repair cost if failed); no annual cash flow | source-verified |
| Invariant / persistence | `assertInfrastructureState` checks the stored id/kind/field/condition/dueDay/dates/limit; runs on night close and snapshot reads | source-verified |
| Repeatability | second year reuses the same asset record; due-day helper is the only year-sensitive computation and is off by 365 (FE-01) | source-verified |
| Exact source symbols | `infrastructureRegistrationCostCents`, `infrastructureAssetNavValueCents`, `assertInfrastructureState`, `infrastructureOverdueDays`, `inspectInfrastructureAsset`, `repairInfrastructureAsset` | source-verified |

## Economic reconciliation (source-derived)

| Item | Year 1 | Note |
|---|---|---|
| Registration | −100,000c | irreversibly sunk; disposal pays nothing |
| Annual inspection | 0c | free; required only on the agent's own policy |
| Failure probability at condition 100 | 0 until due, then driven by overdue | with FE-01 a year-0 inspection makes year 1's due risk 0.73 |
| Repair per failure | −15,000c | direct repair; construct is blocked (FE-02) |
| Field access value | 0c | no field is inaccessible without an entrance; ownership only adds a block risk |
| Drainage/yield value | ≤ 0 | a failed entrance reduces the tile coefficient; a healthy entrance equals no asset |
| Storage/housing/power/theft value | 0c | no consumers for this kind |
| NAV at end of year | +100,000c holding at condition 100 | offset by the 100,000c cash paid; net 0 before failure |

The asset is a pure liability: the only way to avoid a negative outcome is not
to register it. If a scenario or test seeds one, the rational action is to
dispose of it (no cash) or keep it repaired and never let it fail (inspection
is free, but FE-01 makes on-time inspection fail 73% of the time at the annual
boundary).

## Repeatability notes

- Year 2 state is persisted, but the due-day helper (`infrastructureOverdueDays`)
  uses `lastInspectedYearIndex` as the origin year of the due date instead of
  the next cycle; after a year-0 inspection the year-1 overdue is 365 at the
  due day and grows from there, and after a year-1 inspection year 2 is again
  one year overcounted.
- The inspection draw coordinate lacks the year (`FE-10`), so the same-day-of-
  year inspection repeats the same draw across years for a given seed.
- No change to `src/` was made, so no fixed-seed golden/reference hash was
  regenerated.

## Evidence class

`source-verified` arithmetic only. No runtime probe was run; no `bun test` and
no full check chain were executed.
