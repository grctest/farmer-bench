# Stage: persisted state and invariant coverage

Design intent: `lat.md/invariants.md` - optional seams return early when absent but are validated when present; a breach must leave a valid, recorded state (`lat.md/environmental-systems.md#Manure management`).

## Source chain (source-verified)

- The breach path writes:
  - a `ManureApplicationRecord` in `extendedSystems.compliance.manureApplicationRecords`
    (`src/farmbench/engine/state/manure-state.ts#ManureApplicationRecord`);
  - one or more `ComplianceViolation` rows (`src/farmbench/engine/compliance.ts#recordViolation`);
  - scaled field soil nutrients.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` calls
  `assertManureApplicationRecords` and `assertManureManagementPlanState`
  (`src/farmbench/engine/state/manure-invariants.ts`).
- `assertManureApplicationRecords` checks the gross nutrient identities, acres, dates and record ids. It does **not** check `efficacyFactor` bounds.
- `extendedSystems.manureVariances` is declared in `src/farmbench/engine/manure-storage.ts` but is not validated by any invariant.

## Observed state changes

A breaching spread yields a schema-valid state: the record passes the identity checks because the gross values are stored with the factor beside them, and the violations are bounded by `recordViolation`'s append.

## Rejection codes

`TypeError` from the hub only for a corrupt record (bad mass balance, bad date, duplicate ids). A legitimate breach is not rejected.

## Verdict

- A breach leaves a valid, recorded state: **PASS** (runtime **not re-probed**).
- Persisted `efficacyFactor` and `manureVariances` are unvalidated: **FINDING** F5.
