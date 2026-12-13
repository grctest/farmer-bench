# Findings and fixes - certified-organic-ecosystem-farmer

All findings are **source-verified** against current source (no runtime probe
authorized).

## Summary

Critical 0 - High 0 - Medium 1 - Low 2

| ID | Rank | Title |
|---|---|---|
| F09-01 | Medium | USDA Organic's 3-year transition is unreachable in a 365-day run |
| CEO-04 | Low | `allocateExtendedPrograms` has no live caller |
| CEO-05 | Low | Expected-record readout disagrees with the premium gate for multi-year claims |

## F09-01 (Medium): USDA Organic's 3-year transition is unreachable in a 365-day run

- **Evidence:** source-verified. `src/farmbench/catalog/data/certifications/certifications.json`
  gives `organic` `transition_years: 3`, `premium_pct: 18`; its description says the
  premium is carryover-only and cannot be earned within one 365-day run.
  `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` is
  `transition_years * 365 > 365 - clock.day`, which is true every day of the horizon;
  `#certificationStatus` keeps the application `applying` until
  `startedOrdinal + 1095`; `#activeCertifications` therefore never includes it, so the
  premium is 0. `organic_transitional` is 0 years / 9%.
- **Where:** `certifications.ts#certificationUnreachableThisRun`,
  `#certificationStatus`, `#activeCertifications`, `#certificationPremiumPct`;
  `src/farmbench/tools/registry/certification.ts:158` (`CONFIRM_REQUIRED`).
- **Why:** the persona's headline certification cannot pay in the audited horizon. The
  system discloses the limit and requires `confirm: true`, so it is a documented scope
  limitation rather than hidden state - but an agent can still spend the fee with no
  in-run premium.
- **Fix:** either publish a run-length-aware transition (e.g. a one-season organic
  `certified_transitional` profile that upgrades to full organic in later seasons), or
  make `apply_certification` refuse an unreachable claim without `confirm: true` and
  return `premiumCarryoverOnly: true` in the success data. Add a multi-season carryover
  test showing the claim finishing in year 2.
- **Positive regression:** applying for `organic` on day 1 yields no premium in a
  365-day run, the result says `premiumCarryoverOnly: true`, and a carried-over state
  at year 3 day 1 is `certified` with the 18% premium available.
- **Negative regression:** `organic_transitional` pays 9% only after two dated records
  in the year, and no caller answer can shorten the organic transition.

## CEO-04 (Low): `allocateExtendedPrograms` has no live caller

- **Evidence:** source-verified. `src/farmbench/engine/programs.ts:646` defines it;
  grep over `src` and `tests` finds references only in
  `src/farmbench/public/engine-finance.ts:196` and `src/farmbench/public/engine.ts:278`
  (barrel re-exports). No Night sweep or tool invokes it.
- **Where:** `programs.ts#allocateExtendedPrograms`.
- **Why:** a program-allocation helper with no live caller is not an implemented loop;
  either a scripted API is expected to call it or it is dead code that can drift.
- **Fix:** call it from the extended-program settlement in `settlementSweepsNight`
  (or the tool that allocates the pool), or move it out of the engine public API into
  the scripted-only surface with a doc note; add a test that a pool allocation is
  posted once.
- **Positive regression:** two applications against one capped pool allocate exactly
  the pool in one Night pass and the second call is idempotent.
- **Negative regression:** allocation never exceeds `poolCents` and never pays an
  application rejected by `evaluateExtendedProgram`.

## CEO-05 (Low): expected-record readout disagrees with the premium gate for multi-year claims

- **Evidence:** source-verified. `certifications.ts#certificationExpectedRecords`
  subtracts `transition_years` before counting required records
  (`max(1, certifiedYears + 1) * annual`), while `#certificationRecordsComplete`
  requires `annual` records for every year from `startedAt.yearIndex` through the
  current year, including transition years. For `organic` at the moment of
  certification the readout reports 1 year x annual while the gate needs 4 x annual.
- **Where:** `certifications.ts#certificationExpectedRecords`,
  `#certificationRecordsComplete`.
- **Why:** an agent that files the number the readout reports still loses the premium,
  which is material friction exactly when a multi-year claim completes.
- **Fix:** make both functions share one record-year basis (either both include
  transition years or both exclude them), publish the per-year record list, and keep
  the sale-time gate as the authority.
- **Positive regression:** the reported expected-record count equals the count the
  premium gate checks for a certified multi-year claim.
- **Negative regression:** a claim with a record gap in any required year is withheld
  with `CERTIFICATION_PREMIUM_WITHHELD`, regardless of the reported count.

## Prior findings re-checked

- `pollinator_friendly` is 0 years / 6% in the current catalog (earlier 3-year/18%
  values were stale).
- `auditCertificationsNight` is called by `settlementSweepsNight`
  (`src/farmbench/engine/finance/lending-night.ts`).
- `recordCompletedWorkOrder` is called by `src/farmbench/engine/scheduler/index.ts`.
- The `executeCommand` auto-log path is intentionally dead; the scheduler hook is the
  live path.
