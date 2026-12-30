# Stage 3 — Enrollment

`ecosystemEnrollmentRecordForSeason` must persist one enrollment per field and
season with the published 400¢/acre registry fee and a five-year term; duplicate
and expired attempts must fail safely.

## Evidence matrix

| Item | Source symbol / location | Behaviour | Evidence class |
|---|---|---|---|
| Enrollment record builder | `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` (line 188) | validates practice/crop, dates, positive acres, contract years and uncertainty; sets `status: 'enrolled'`, `creditUnit`, `started/ends` dates, `registryFeeCents`, `permanenceYears = min(permanence, contractYears)` | source-verified |
| Season path | `#ecosystemEnrollmentRecordForSeason` (line 638) | forces `contractYears = ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`; `permanenceYears = min(5, 1) = 1` | source-verified |
| Fee | `#ecosystemRegistryFeeCents` (line 157) | `round(400 × acres)` | source-verified |
| Record id | `#allocateEcosystemRecordId` (line 50) | engine-allocated `ECO-<year>-<day>-<seq>`; caller `recordId` is ignored/echoed for the season tool | source-verified |
| Duplicate guard | `#ecosystemEnrollmentDuplicate` (line 412) | blocks an active record with the same `programId`, `fieldId`, `startedYearIndex` | source-verified |
| Stacking guard | `#ecosystemStackingConflict` (line 398) | blocks any active record on the same field and same `startedYearIndex` | source-verified |
| Shared guard | `#ecosystemEnrollmentGuards` (line 433) | returns `ALREADY_ENROLLED` / `PROGRAM_CONFLICT`; called by both annual (`advanced-systems.ts:2186`) and season (`programs.ts:1591`) handlers | source-verified |
| CRP guard | `programs.ts#crpConservationConflict` called at `advanced-systems.ts:2168` and `programs.ts:1547` | refuses on a parcel with a CRP application or paid year | source-verified |
| Fee posting | `postLedgerEntry` in both handlers (`advanced-systems.ts:2241`, `programs.ts:1651`) | debit `professional_fees`, credit `cash`; `INSUFFICIENT_FUNDS` before any posting | source-verified |
| Persisted state | `state.ecosystemMarkets.records`, `nextRecordSequence`, `lastUpdate*` | written by both handlers (`advanced-systems.ts:2267`, `programs.ts:1677`) | source-verified |
| Invariants | `state/invariants-advanced-systems.ts#assertEcosystemRecord` (line 1116) | validates unique id, known field, status, positive acres, dates, credits, fee, uncertainty, permanence, sequence | source-verified |
| Expiry / duplicate failure | `#expireEcosystemRecords` (`ecosystem-markets.ts:930`) and Night sweep (`expireEcosystemRecordsForState`, line 973) | enrolled/pending records whose end date passed become `expired`; expired/rejected records return `record_not_active` on verify | source-verified |
| Season practice prerequisite | season handler `programs.ts:1564-1576` requires `ecosystemFieldPracticeEligible(...).ok` | makes season enrollment depend on the unsatisfiable evidence gate (EB-13) | source-verified |

## End-to-end trace

- **Public tool / action**: `enroll_ecosystem_market` (annual, domain `ecosystem_markets`, phase `*`) and `enroll_ecosystem_market_season` (domain `programs`, phase `M/A/E`). `cancel_ecosystem_enrollment` (domain `programs`, phase `M/A/E`) removes/cancels a record.
- **Registration / availability**: provider-visible; no state predicate or prerequisite; season/cancel available morning/afternoon/evening only.
- **Handler**:
  - annual `advanced-systems.ts:2089-2290`: catalog lookup → field/practice eligibility (only `no_field`/`unknown_field` fatal) → CRP conflict → `ecosystemEnrollmentGuards` → `allocateEcosystemRecordId` → `ecosystemEnrollmentRecord` → fee → ledger/state write.
  - season `programs.ts:1518-1695`: catalog lookup → short-term program → CRP conflict → full `ecosystemFieldPracticeEligible.ok` → reused-id check → `ecosystemEnrollmentGuards` → `allocateEcosystemRecordId` → `ecosystemEnrollmentRecordForSeason` → fee → ledger/state write.
- **Engine mutation**: appends one record and increments `nextRecordSequence`; charges the registry fee.
- **Scheduler / Night caller**: `expireEcosystemRecordsForState` from `compliance.ts#sweepComplianceFilings` (called by `lending-night.ts#settlementSweepsNight`) and `advanceFinancialLifecycles` from `lifecycle-night.ts#financialLifecyclesNight`; both run in the Night chain.
- **Persisted state / invariants**: `assertEcosystemMarkets`/`assertEcosystemRecord` validate the collection; no invariant enforces one-record-per-field-year or crop eligibility (the guards are handler-level only).
- **Observation / alert**: `get_ecosystem_markets` publishes the records; `buildSalesObservationSlices` publishes an `ecosystem` slice (status, terms, settlementQuoteCents, evidenceLogged, enablingTool) — often pruned by the 900-char budget (EB-08); `namedDeadlines` emits an `ecosystem_contract_end` deadline.
- **Ledger / NAV settlement**: fee is expensed to `professional_fees`; an enrolled record has zero NAV (`ecosystemNavCents` requires `status === 'verified'`).
- **Exact source symbols**: `ecosystemEnrollmentRecord`, `ecosystemEnrollmentRecordForSeason`, `ecosystemRegistryFeeCents`, `allocateEcosystemRecordId`, `ecosystemEnrollmentGuards`, `ecosystemEnrollmentDuplicate`, `ecosystemStackingConflict`, `crpConservationConflict`.

## Stage verdict

**Partially functional.** The annual enrollment path exists, charges the
published 400¢/acre fee, and refuses duplicate program-field-year enrollments
and CRP conflicts. It is not fully functional: the season path is hard-blocked
by EB-13, the season path silently converts the catalog 5-year term to 1 year
(EB-03), the annual path can accept acreage beyond the field and defers the
practice prerequisite (EB-09), and the cross-year overlap guard only compares
`startedYearIndex` (EB-06).

