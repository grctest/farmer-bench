# Findings and fixes — `arc_plc` (FSA ARC/PLC)

Severity-ranked, **source-verified** against current `src/farmbench`. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider. Frame: seed 7, `standard`, default opening with base acres, 365-day horizon; no runtime success claimed.

## FP-01 — `get_programs` recomputes eligibility from the current day [High]

- **Evidence**: `tools/registry/observe.ts#get_programs:1238–1250` passes `enrolledDay: state.clock.day` and `acreageReportDay: acreageReportDayFor(...)` to `engine/programs.ts#fsaEligibility`. A valid election recorded on day 20 is reported `MISSED_ENROLMENT` when the agent calls `get_programs` on day 100, even though `apply_grant` and `postFsaArcPlc` use the recorded `fsa_election_day:` marker.
- **Impact**: a materially misleading provider-facing readout after day 30; an agent may conclude its valid enrolment failed.
- **Exact fix**: in `tools/registry/observe.ts#get_programs`, read `fsaElectionDay(applications, yearIndex, crop)` from `engine/programs.ts` (or the `fsa_election_day:` application key) and pass that to `fsaEligibility`, with `FSA_ENROLMENT_DEADLINE_DAY` as the published threshold; keep `state.clock.day` only for the signup-window flag.
- **Positive regression**: a day-20 election queried on day 100 still reports `eligible:true` with base acres and a day-215 payment deadline.
- **Negative regression**: a day-31 election (outside both windows) reports `MISSED_ENROLMENT` and no payment.

## FP-02 — Duplicate payment claims are silent no-ops [Medium]

- **Evidence**: `engine/programs.ts#postFsaArcPlc:1236` checks `paidKey = fsa_paid:<year>:<crop>` and `continue`s without a notice or code when already present; the marker is appended after settlement (`programs.ts:1385+`).
- **Impact**: idempotence is correct (no double cash), but the prompt's "rejection code on a duplicate claim" is absent; an agent cannot distinguish a duplicate from a withheld payment.
- **Exact fix**: append a `NOTICE-FSA-DUPLICATE-<crop>-<year>` notice with code `ALREADY_PAID` on the duplicate branch in `postFsaArcPlc`, without posting cash.
- **Positive regression**: first eligible day-215 sweep posts exactly one ledger entry and marker.
- **Negative regression**: a second sweep emits `ALREADY_PAID`, posts zero cash and leaves NAV unchanged.

## FP-03 — `close_program_documents` cannot close ARC/PLC by program id [Medium]

- **Evidence**: `tools/registry/programs.ts#close_program_documents:1028–1045` resolves `definition = DISASTER_PROGRAMS[programId] ?? COST_SHARE_DEFINITIONS[programId]`; `arc_plc` is in neither map, so `programId:'arc_plc'` with no `requiredDocuments` returns `VALIDATION_ERROR`. `postFsaArcPlc` requires `fsaDocumentClosureReady(apps, crop)` (`programs.ts:1282`). `get_programs` advertises `close_program_documents` as the day-215 enabling tool (`observe.ts:1271–1274`).
- **Impact**: the advertised enabling path fails unless the agent supplies an explicit `requiredDocuments` list it cannot discover from the tool response.
- **Exact fix**: add an `arc_plc` definition to the closure lookup in `tools/registry/programs.ts#close_program_documents` (with the published required document set), and include `missingDocuments` in the `get_programs` deadline row.
- **Positive regression**: `close_program_documents programId=arc_plc` with filed documents produces the `program_docs_closed:` marker and the day-215 payment settles.
- **Negative regression**: missing documents return `MISSING_DOCUMENT`, payment is withheld with `FSA_DOCUMENTS_INCOMPLETE`, and no cash posts.

## FP-04 — `crpEnrollmentEffects` is not caller-free [Low]

- **Evidence**: `engine/programs.ts#crpEnrollmentEffects` is called by `tools/registry/leases.ts#enroll_crp:1719` in its OK response data; `allocateExtendedPrograms` is exported only through `public/engine.ts`/`public/engine-finance.ts` with no production caller. The prompt's "no production caller" premise is stale for the former, correct for the latter.
- **Impact**: an auditor relying on the stale premise may mis-score the advisory boundary; the live call is readout-only, so no CRP cash is affected.
- **Exact fix**: documentation-only — update the prompt/`lat.md` statement to "advisory readout only (enroll_crp), not a settlement authority".
- **Positive regression**: enrolling a rented CRP parcel returns plantable/insurance/rent-acre effects computed from state acres and consent.
- **Negative regression**: a `crp:` application never produces an `FSA_PAYMENT` ledger line; CRP rental comes from `finance/transfers-night.ts#crpRentalNight`.

## Verified-correct boundaries (not findings)

- `fsaEligibility` is live (`apply_grant:663`, `get_programs:1238`); AGI ceiling, payment limit, base-acre factor and deadlines are state-derived.
- `arcPaymentCents` uses 86% guarantee, 10% cap, 85% base-acre factor and integer cents (`programs.ts:241–264`).
- `file_acreage_report` enforces day 137 with `DEADLINE_PASSED` (`tools/registry/finance.ts:1304–1315`); `apply_grant` also rejects out-of-window elections (`registry/programs.ts:605–621`).
- Day-215 spot check uses `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` and `FSA_SPOT_CHECK_CODE = 'ACREAGE_SPOT_CHECK_FAILED'` (`programs.ts:674, 130`).
- Night caller is live (`engine/finance/lending-night.ts:137`); payment is once-per-year via `fsa_paid:` marker and posts a balanced ledger entry.
