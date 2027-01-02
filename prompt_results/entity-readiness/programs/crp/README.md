# Prompt: CRP conservation reserve program (FarmBench individual-entity audit)

Audit report for `prompts/plan-prompt/program-02-crp-conservation-reserve.md`, re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Overall verdict

**Fully functional** (after the implementation pass on 2027-01-01 that closed CR-01..CR-12; original audit evidence below is preserved).

The `crp` program has a real, live, once-a-year payment path: `enroll_crp` writes the parcel-scoped `crp:<parcelId>` application, `file_acreage_report` supplies the timely report the handler requires, Night (`crpRentalNight`, called from `createFinanceSystem`) pays `crpAnnualPaymentCents(parcel.acres)` from the calibrated band under the annual cap with a `crp_paid:<yearIndex>` once-guard, and the ledger posts cash against `gov_payments` once. `postFsaArcPlc` correctly ignores CRP, and the state invariant hub validates the program seams.

Every gate that was absent or unreachable in the original audit is now enforced in source and covered by regression tests in `tests/unit/entity-readiness/crp-implementation.test.ts`:

- CRP enrolment enforces the day-30 deadline and the autumn signup window (`MISSED_ENROLMENT` / `SIGNUP_WINDOW_CLOSED`) (CR-01).
- The opening lease `home_place_40` is a `program_eligible` parcel, so an eligible parcel is reachable before the day-30 deadline (CR-02).
- The provider-facing `enroll_crp` schema advertises `leaseId`, and a leased parcel without one is refused with `LEASE_REQUIRED` (CR-03).
- The cover-breach gate consults the persisted `crp_planting` violation, so a cash crop harvested before the sweep is still withheld, fined and unenrolled (CR-04).
- CRP enrolment requires a current-year `cover_mix` acreage report within the 5% `FSA_ACREAGE_SPOT_TOLERANCE_PCT` spot check (CR-05).
- The `crp_planting` breach is priced once at the rental sweep; the inspection lottery skips it (CR-06).
- `get_programs` always publishes the CRP block with eligible and enrolled parcels, enrolled acres, signup window, enrolment and acreage-report deadlines, the band rate and the contract term (CR-07).
- The 10–15 year commitment is persisted as `crp_contract:<parcelId>:<startYear>`; `unenroll_crp` returns `CRP_CONTRACT_ACTIVE` until the term expires or the caller accepts the early-exit clawback (CR-08).
- The rental sweep fires only on the advertised payment day (`crpPaymentDay()`, 275) (CR-09).
- No `PROGRAM_APPLICATION_PENDING` notice is emitted for an enrolled CRP key, and the CRP deadlines point at `get_programs` (CR-10).
- `crpEnrollmentEffects.rentObligationAcres` is zero for an owned parcel; `crpCatalogParcelEligible`/`crpContractYears` are live callers (CR-11).
- The `enroll_crp` description states the calibrated band, the payment sweep and the free-will breach penalty (CR-12).

- Technical support: **fully functional** — the registration, reachability, handler, Night posting, ledger and invariant wiring are live, and the stage gates (deadline, signup window, eligibility, cover report/spot check, contract term, breach) are enforced and covered by tests.
- Economic result: **not established** — no fixed-seed dispatcher run was executed; the source-derived arithmetic stays as recorded in stage 8. The opening scenario now also holds a `program_eligible` leased parcel (`home_place_40`), so the day-1 enrolment path is reachable.
- Evidence classes used: `source-verified` (current source), `committed-artifact` (existing test files), `runtime-probed` (targeted unit tests executed in the implementation pass; see verification.md).

## Seed, ruleset, scenario and horizon

- Seed: `3` (the published lens fallback seed, `src/farmbench/runner/scenario-library.ts#LENS_COUNTERFACTUAL_FALLBACK_SEED`).
- Ruleset: `standard` (`configId: 'standard'`, `src/farmbench/engine/scenario.ts`).
- Opening scenario: default standard opening from `buildStartingState` — a single leased parcel (`home_place_40`), opening cash 10,000,000¢ (`STARTING_CASH_CENTS`); since the implementation pass `home_place_40` carries the `program_eligible` feature, so a CRP-eligible leased parcel is reachable from day 1 (original audit: it was non-eligible).
- Horizon: 365-day crop year; repeatability assessed over the year 0 → year 1 boundary (730 days).
- No dispatcher probe was run; seed, ruleset, scenario and horizon are recorded for any future probe.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-eligibility-and-enrolment.md](stage-2-eligibility-and-enrolment.md)
- [stage-3-acreage-deadlines-and-records.md](stage-3-acreage-deadlines-and-records.md)
- [stage-4-payment-computation.md](stage-4-payment-computation.md)
- [stage-5-night-posting-and-once-only-settlement.md](stage-5-night-posting-and-once-only-settlement.md)
- [stage-6-live-path-versus-advisory.md](stage-6-live-path-versus-advisory.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md)

## Method

- Followed `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Evidence classes: `source-verified` for all code claims unless labelled `committed-artifact` (existing test files read, never executed) or `historical` (prior report statements, not relied on).
- `bun test`, the full check chain and any live model provider were deliberately not run. No source, test, catalog, config or `lat.md/` file was modified. `prior/` and `probes/` (absent in this folder) were not touched.
- One non-mutating inspection of the live module graph was run to enumerate the exported `enroll_crp`/`unenroll_crp`/`get_programs`/`apply_grant` schemas and the registered tool count; this is a schema read, not a dispatcher probe.
