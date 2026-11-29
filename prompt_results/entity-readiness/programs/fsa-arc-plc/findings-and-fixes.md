# Findings and fixes — FSA ARC/PLC (re-run against current source)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; no runtime success claimed.

## FA-01 — Readout eligibility uses current day, not recorded election day [Medium]

- **Evidence**: `tools/registry/observe.ts#get_programs:1292-1304` calls `fsaEligibility({enrolledDay: state.clock.day, ..})`, whereas `apply_grant` records `fsa_election_day:<year>:<crop>:<day>` (`tools/registry/programs.ts:652-690`, helper at `:198`) and `postFsaArcPlc` relies on the persisted election key (`engine/programs.ts:1223`).
- **Impact**: after day 30 an election legally recorded on day ≤30 can read `eligible: false` / `MISSED_ENROLMENT`, contradicting the settlement path. Observation-only; no cash effect.
- **Exact fix**: in `observe.ts#get_programs`, derive `enrolledDay` from the `fsa_election_day:` application key (the same `fsaElectionDay` helper used by `apply_grant`) before calling `fsaEligibility`.
- **Positive regression**: a day-30 election read on day 200 shows `eligible: true` and the same base acres as settlement.
- **Negative regression**: a day-31 election still reports `MISSED_ENROLMENT`.

## FA-02 — FSA document-closure gate has no published default document set [Medium]

- **Evidence**: `postFsaArcPlc` withholds when `fsaDocumentClosureReady(apps, crop)` is false (`engine/programs.ts:1284-1300`) and discloses `enablingTool: close_program_documents`; but `close_program_documents` (`tools/registry/programs.ts:1019-1131`) resolves required documents only from `DISASTER_PROGRAMS`/`COST_SHARE_DEFINITIONS` (`:1028-1035`), neither containing `arc_plc`/`fsa`, so the agent must supply an unpublished `requiredDocuments` list plus matching documents.
- **Impact**: a legally elected and spot-check-passing crop can be silently unpaid with `FSA_DOCUMENTS_INCOMPLETE` and no discoverable document list.
- **Exact fix**: add an `arc_plc` definition to `COST_SHARE_DEFINITIONS` with the published FSA `requiredDocuments`, and have `close_program_documents` disclose those in `MISSING_DOCUMENT.data` (already returns `required`/`missing`).
- **Positive regression**: closing the published FSA set produces `program_docs_closed:arc_plc` and the day-215 payment posts.
- **Negative regression**: an unclosed set withholds payment with a specific missing-document list.

## FA-03 — `signupWindowUnenforced` readout field is stale [Low]

- **Evidence**: `engine/fsa.ts:42-43` documents the Sep 16–Dec 11 window as "disclosed, not enforced", but `fsaPaymentReadout` hardcodes `signupWindowUnenforced: false` (`:109`) and `apply_grant` enforces the window (`tools/registry/programs.ts:257,291+`).
- **Impact**: the field name/comment misleads an agent reading the contract; behavior itself is correct.
- **Exact fix**: documentation-only — rename/remove `signupWindowUnenforced` or update its comment to "enforced by apply_grant; readout reports enforced".
- **Positive regression**: readout and handler agree that post-window elections return `DEADLINE_PASSED`.
- **Negative regression**: no payment is posted for an out-of-window election regardless of the readout flag.

## Now-fixed / resolved

- `fsaEligibility` is live in `engine/programs.ts:168` and called from `tools/registry/programs.ts:663` and `observe.ts:1292`.
- `crpEnrollmentEffects` **has** a live caller at `tools/registry/leases.ts:1739`; the prompt's "no production caller" claim is false.
- `postFsaArcPlc` is wired at `engine/finance/lending-night.ts:127`, with `fsa_paid:` once-guard (`:1237-1238` in the registry seam), spot check (`:1262-1283`) and doc closure (`:1284-1300`).

## Non-findings / verified-correct boundaries

AGI ceiling/payment limit/base-acre factor are enforced in `fsaEligibility` and `arcPaymentCents`/`plcPaymentCents`; integer cents throughout; election, acreage and payment days are published via `get_programs`. No dispatcher was run; runtime success is not claimed.
