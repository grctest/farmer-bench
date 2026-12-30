# Stage 7 — Observation and alerts

Verify `get_programs` and `buildObservation` disclose eligibility, enrolled acres, report and payment deadlines and the next enabling tool.

## Evidence matrix

| Surface | Source | What it discloses | Evidence class |
|---|---|---|---|
| `get_programs` — already-enrolled CRP | `src/farmbench/tools/registry/observe.ts` (CRP block, `crpParcels.length > 0`) | `programId: 'crp'`, `parcels: string[]`, `contractLengthYears {min,max}`, `paymentMonth`, `paymentDay`, `annualCapCents`, a `crp_rental` deadline, `enablingTool: 'enroll_crp'` | source-verified |
| `get_programs` — **not yet enrolled** | same | **no CRP entry at all** — no eligibility, no eligible-parcel list, no signup window, no enrolment/report deadline, no rate | source-verified |
| `get_programs` — enrolled acres | same | absent: returns parcel ids only, no acres and no total | source-verified |
| `get_programs` — enrolment/report deadlines | same | absent: only the rental payment deadline is published for CRP (the FSA deadlines are published only for ARC/PLC crops) | source-verified |
| `get_programs` — next enabling tool | same | CRP block `enablingTool: 'enroll_crp'`, but the parcel is already enrolled; the CRP deadline's `enablingTool` is `get_programs` (self) | source-verified |
| `apply_grant` redirect | `src/farmbench/tools/registry/programs.ts` `programId === 'crp'` | `UNSUPPORTED`, `enrollingTool: 'enroll_crp'`, `eligibleParcels: string[]`, `eligible: boolean` | source-verified |
| `get_land_auctions` | `src/farmbench/tools/registry/land-auctions.ts` | `programEligible: true` on `auction_crp_ready_sale` | source-verified |
| `get_fields` | `src/farmbench/tools/registry/observability.ts` | `programEligible: true` on eligible parcels' fields, `parcelFeatures` | source-verified |
| `buildObservation` — deadlines | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (line 1245) | `crp:rental` due `crpPaymentDay()` with `enablingTool: 'enroll_crp'` — only once enrolled | source-verified |
| `buildObservation` — program hints | `src/farmbench/engine/observe-views.ts:2500` (`slices.programHints`) | `{ id: 'crp:<parcel>', enablingTool: 'enroll_crp' }` | source-verified |
| `buildObservation` — pending-review notice | `src/farmbench/engine/finance/compliance-night.ts:142` | every Night emits `PROGRAM_APPLICATION_PENDING: "Program applications are pending review: crp:<parcel>"` while any `crp:` key persists | source-verified |
| `buildObservation` — CRP eligibility | `src/farmbench/engine/observe.ts` | no CRP mention (no "eligible programmes" slice) | source-verified |

## End-to-end trace

- **Public tool / action**: `get_programs` (observe, `*`), `get_notices`, the observation envelope from `buildObservation`.
- **Registration / availability**: `get_programs` always available (`phase: '*'`).
- **Handler**: `get_programs` in `observe.ts`; `namedDeadlines` in `observe-alerts.ts`; `buildObservation` in `observe.ts` assembling `observe-views.ts` and `observe-alerts.ts`.
- **Engine mutation**: read-only.
- **Scheduler / Night caller**: `compliance-night.ts` writes `PROGRAM_APPLICATION_PENDING` nightly while enrolled.
- **Persisted state / invariants**: reads `programsState.applications` / `funds`.
- **Observation / alert**: as the matrix.
- **Ledger / NAV settlement**: none (read-only).
- **Exact source symbols**: `get_programs`, `buildObservation`, `namedDeadlines`, `programHints`, `PROGRAM_APPLICATION_PENDING`.

## Stage verdict

**Partially functional.** Observation of the *enrolled* state is real (parcels, contract length, payment month/day, cap, rental deadline, a program hint and a pending notice). Observation of the *decision* state is effectively absent: before enrolment nothing in `get_programs` or `buildObservation` advertises that CRP exists, which parcels are eligible, the signup/enrolment/report deadlines, the annual rate, or the next enabling tool; and after enrolment the published "next enabling tool" and the nightly pending-review notice are misleading (CR-07, CR-10).
