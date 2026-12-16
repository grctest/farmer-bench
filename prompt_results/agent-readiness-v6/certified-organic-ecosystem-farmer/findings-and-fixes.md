# Findings and fixes - certified-organic ecosystem farmer

Prior-audit notes are historical leads; each item was re-checked against current source.

## ECO-01 - Annual ecosystem enrollment skips guards the season path enforces (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts:1995-2065` (`enroll_ecosystem_market`):
  - eligibility reasons are filtered to only `no_field`/`unknown_field`, so any other ineligibility reason (e.g. practice mismatch, missing evidence) does not block;
  - no duplicate `recordId` check, no `ecosystemEnrollmentDuplicate`, no stacking check;
  - default id `ECO-${year}-${day}-${records.length + 1}` is length-based and can be reused after records are cancelled/expired.
  Compare `src/farmbench/tools/registry/programs.ts:1512-1575` (`enroll_ecosystem_market_season`), which rejects an existing `recordId` and checks duplicates.
- **Why:** two public paths to the same economic program with different integrity; a replayed or cancelled enrollment can duplicate a field-year claim or reuse an id.
- **Fix:** extract one `enrollEcosystemRecord(state, input, program, {shortTerm})` used by both handlers; allocate ids through `nextSequenceAfter`/a persisted high-water mark; require all eligibility reasons to be empty.
- **Positive regression:** enrolling the same program/field/year twice via the annual path returns the same duplicate code as the season path.
- **Negative regression:** a fresh annual enrollment still posts one registry fee and one record.

## ECO-02 - Unknown practice falls back to `['plant']` (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` (230-241): a catalog miss returns `['spray']`/`['harvest']` by keyword, else `['plant']`.
- **Why:** a mistyped or new practice can be verified by an unrelated filed action, weakening the evidence gate the credit depends on.
- **Fix:** return `[]`/throw for an unknown practice so verification fails closed; keep the catalog mapping as the only source.
- **Positive regression:** `practice: 'no-till'` (not catalog) is rejected with `unknown_practice` rather than accepted on a plant record.
- **Negative regression:** catalog practices still resolve to their exact action sets.

## F09-01 - Multi-year organic certification cannot complete in one run (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/certifications.ts:187-223` (`certificationUnreachableThisRun`), catalog `organic` with a 3-year transition; the reachable profile is `ORGANIC_TRANSITIONAL_DEFINITION` (`transition_years: 0`, 9% premium) at line 25.
- **Why:** a core advertised program is a carryover-only claim inside the benchmark horizon. It is disclosed, so this is a horizon limitation, not a hidden failure.
- **Fix:** either add a one-season organic pilot program or document in the observation that only the transitional claim is reachable (already partly done through the unreachable reason).
- **Positive regression:** applying to `organic` returns `unreachableThisRun` with the reason; applying to `organic_transitional` reaches certified status.
- **Negative regression:** no premium is paid without complete records.

## CERT-01 - No fixed-seed certification/credit margin (High)

- **Evidence class:** committed-artifact (absence).
- **Where:** `docs/reference/scripted-year-baseline.json` is mixed and unprofitable on seeds 1-3; no certification-only attempt.
- **Fix:** add a certification+credits lifecycle driver with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.

## Not confirmed / not re-reported

- `pollinator_friendly` values were re-checked: the catalog is the current source (0 years, 6%), so the older 3-year/18% claim is stale and not repeated.
- `auditCertificationsNight` is called by `src/farmbench/engine/finance/lending-night.ts:134`; `recordCompletedWorkOrder` is called by the scheduler; `executeCommand` is intentionally unwired.
