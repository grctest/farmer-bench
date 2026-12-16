# Findings and fixes - ecosystem-credit stacking farmer

Resolved items in the prompt (program-authority wave, live evidence binding, F101-01 distinct practices) are not re-reported.

## ECO-01 - Practice evidence is not year-bound (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (201-227) matches operations-log rows by `filedByAgent`, `action` and `targetId` only; it never compares the row's `yearIndex`/`day` with the record's or the current crop year.
- **Why:** an action filed in an earlier year can satisfy a current-year credit claim, so a one-time filed action can be reused across years.
- **Fix:** require each matched row to fall in the claimed program-year window (record year or `state.clock.yearIndex`), and prefer the newest matching row.
- **Positive regression:** a prior-year row alone yields `invalid_evidence`.
- **Negative regression:** a current-year row still verifies.

## ECO-02 - Unknown practice falls back to `['plant']` (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` (230-241): catalog miss -> keyword (`spray`/`harvest`) -> `['plant']`.
- **Why:** a mistyped or new practice is accepted on an unrelated filed action.
- **Fix:** return `[]` or throw for unknown practices; keep `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` the only source.
- **Positive regression:** an unknown practice is rejected with a named reason.
- **Negative regression:** all three catalog practices keep their distinct action sets.

## ECO-03 - Annual enrollment skips duplicate/stacking guards (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts:1995-2065` versus `src/farmbench/tools/registry/programs.ts:1512-1575`.
- **Why:** two public paths to one program with different integrity; default id `ECO-<year>-<day>-<records.length+1>` is reusable after cancellation.
- **Fix:** share one enrollment engine function and a persisted id allocator; check `ecosystemEnrollmentDuplicate` and `ecosystemStackingConflict` in both.
- **Positive regression:** duplicate program/field/year is refused identically by both tools.
- **Negative regression:** a fresh enrollment posts one registry fee and one record.

## ECO-101 - Credits-only margin unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no credits-only attempt; the mixed reference is unprofitable on seeds 1-3.
- **Fix:** add a credits-only driver/lens with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.
