# Stage 6 — Compliance and acreage

**Persona:** pure tenant farmer (lease-only, zero owned acres).
**Evidence parameters:** seed `1` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

File the per-crop acreage report from a lease-only farm, elect ARC/PLC, close the
programme documents, read the FSA payment, and keep conservation-program
eligibility (`enroll_crp`) working for a tenant.

## Tool surface

| Tool | Domain | Phase | Registration | Engine path |
| --- | --- | --- | --- | --- |
| `file_acreage_report` | finance | M/A/E | `financeToolEntries` 36.11 | `acreageReportKey`, `complianceFiledKey` |
| `apply_grant` | programs | M/A/E | `programsToolEntries` 24 | `fsaProgramYearIndexFor`, `postFsaArcPlc`, disaster evaluation |
| `close_program_documents` | finance | M/A/E | `programsToolEntries` 27.4 | `programDocumentClosure`, `programDocsClosedKey` |
| `get_fsa_payment` | finance | `*` | `financeToolEntries` 37 | `fsaPaymentReadout`, `acreageSpotCheck` |
| `get_programs` | observe | `*` | `observeToolEntries` | `fsaPaymentReadout`, filed acreage |
| `enroll_crp` | leases | M/A/E | `leasesToolEntries` 30 | `programStackingConflict`, conservation restriction |
| `unenroll_crp` | leases | M/A/E | `leasesToolEntries` 31 | removes `crp:<parcelId>` |

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | unique names; acreage tool has its own fallback key set | source-verified | Pass except PTF-14/15 |
| Reachable | no owned-land gate on `file_acreage_report`; opening `programs.baseAcres` exist; acreage deadline day 137 | source-verified | Pass |
| Executed | filing appends `acreage_report:<year>:<crop>:<acres>:<day>` plus `fsa_acreage_day:` and `compliance_filed:` markers; re-filing same year/acreage is idempotent and keeps the earliest day | source-verified | Pass |
| Effective | `fsaPlantedAcresForCrop` walks `state.fields` (leased fields included) and prefers standing → field history → base acres; `acreageSpotCheck` compares filed vs planted with a 5% tolerance | source-verified | Pass |
| Observable | `get_fsa_payment` publishes `plantedAcres`, `plantedSource`, `filedAcres`, `verification`, `receivableValuation`; `get_programs` reads the same authorities | source-verified | Pass |
| Settled/durable | ARC/PLC payment is once-guarded by `fsa_paid:<year>:<crop>` and the ledger once key; the spot check posts nothing and keeps one notice per crop-year | source-verified | Pass |
| Repeatable | prior-year reports are year-scoped and cannot satisfy the next year | source-verified | Pass |

## Tenant-relevant behaviour

- **Acreage filing is not ownership-gated.** The handler checks only crop,
  positive filed acres, current year and the day-137 deadline. The description
  explicitly says "including from a lease-only farm", and no `tenure` check
  exists in the handler.
- **Planted evidence includes leased fields.** `fsaPlantedAcresForCrop`
  iterates `state.fields`, which contains leased fields; it does not consult
  `land.parcels`.
- **Spot checks are state-backed.** `acreageSpotCheck` rejects over-filing and
  under-filing beyond 5% (or any filing when nothing was planted), and
  `fsaPaymentReadout` withholds an ARC payment when the benchmark fails state
  validation. A caller cannot self-attest acreage.
- **ARC/PLC election** is per crop and per programme year; the election day is
  recorded and the signup window is enforced after the legacy day-30 deadline.
- **Day-215 FSA settlement** rechecks eligibility before posting.

## PTF-14 (High) — a tenant cannot enroll its leased parcel in CRP

`enroll_crp` requires, for a leased parcel, a signed active lease id:
`src/farmbench/tools/registry/leases.ts#leasesToolEntries` reads
`leaseId`/`lease_id` and searches `state.leases.agreements` for it. The exported
schema for `enroll_crp` carries `parcelId` but not `leaseId` (absent from
`raw.tools.enroll_crp`, from `COMMON_TOOL_ARG_KEYS`, and from
`REQUIRED_TOOL_ARGS`). `leaseId` is in the broad validation key set, so a guessed
argument would be accepted at dispatch, but a schema-driven agent cannot express
it. Because the pure tenant's only land is leased, the CRP path is effectively
dead for the persona. When it does run, `crpRentalNight` pays the full calibrated
rental to the tenant with no linkage to rent paid, which compounds PTF-01.

## PTF-15 (Medium) — `close_program_documents` cannot express filed documents

The handler reads `documents` (array), `requiredDocuments` and `references`.
All three are accepted by the broad dispatch key set (the validation vocabulary
is shared across tools), but none appears in the exported provider schema for
`close_program_documents` (no per-tool fallback entry, and `COMMON_TOOL_ARG_KEYS`
does not include them). The tool can only be called with a `programId` and a
`doc`/`documentId`, so the documented "with the documents you filed" path is not
expressible by a schema-driven agent. Closing a known programme still works when
the required documents were already persisted by other paths.

## Cross-check against the conservation field gate

`enroll_crp` writes a `CRP_COVER` conservation restriction on the lease. The
agronomy pass (`src/farmbench/engine/agronomy.ts#createAgronomySystem`) then
stops crop development on restricted fields, and `crpRentalNight` withholds the
rental and applies a clawback/fine if a cash crop stand exists. The restriction
is enforced; the problem is reaching enrollment and the rent/possession
accounting around it.

## Trace contract

| Required field | Result | Class |
| --- | --- | --- |
| Public tool/action and exact schema | `file_acreage_report` (generated), `apply_grant` (declared + extras), `close_program_documents` (generated; payload keys absent), `get_fsa_payment` (generated), `enroll_crp` (generated; `leaseId` absent), `get_programs` | source-verified |
| Registration and availability predicate | `financeToolEntries` 36.11/37, `programsToolEntries` 24/27.4, `leasesToolEntries` 30/31, `observeToolEntries`; phase M/A/E or `*`; no state prerequisite | source-verified |
| Handler | the respective registry entries; `fsaPaymentReadout` | source-verified |
| Engine mutation | `acreageReportKey`, `complianceFiledKey`, `fsaProgramYearIndexFor`, `postFsaArcPlc`, `programDocumentClosure`, `programStackingConflict` | source-verified |
| Scheduler/Night caller | `settlementSweepsNight` FSA pass; `crpRentalNight`; `postFsaArcPlc` on the day-215 sweep | source-verified |
| Persisted state and invariants | `programsState.applications`/`funds`, `scheduled`, `leases.agreements` (CRP restriction) | source-verified |
| Observation/alert | `get_fsa_payment` (`plantedAcres`, `verification`, `receivableValuation`), `get_programs`, programme deadlines | source-verified |
| Ledger/NAV | `gov_payments`/`receivables`/`cash`; no caller price | source-verified |
| Exact source symbol | `src/farmbench/engine/programs.ts#acreageReportKey`, `#acreageSpotCheck`, `src/farmbench/tools/registry/finance.ts#financeToolEntries` | source-verified |

## Stage verdict

**Partially functional.** Direct acreage filing, ARC/PLC election, FSA readout
and spot checks work for a lease-only farm. CRP enrollment on leased land and the
programme-document filing path are not expressible through the exported tool
schemas.

## Proposed regression scenarios (summary)

- Positive: a tenant files `corn: 40` before day 137, reads `plantedAcres: 40` after planting, and receives the Day-215 ARC payment once.
- Negative: a filed 80 acres against 40 planted acres fails the spot check and posts nothing.
- Positive: a leased `program_eligible` parcel enrolls in CRP by passing `leaseId`.
- Negative: a repeating CRP payment cannot post twice in one year, and a cash-cropped CRP parcel is withheld and unenrolled.
- Positive: `close_program_documents` accepts the filed document list and records the closure marker.
