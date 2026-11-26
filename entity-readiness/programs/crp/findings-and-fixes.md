# Findings and fixes — `crp` program (Conservation Reserve Program)

Severity-ranked. All claims are source-verified against current `src/farmbench` unless marked otherwise. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

### P-02 — `crpEnrollmentEffects` and `allocateExtendedPrograms` have no production caller [High]

- **Evidence:** `engine/programs.ts#crpEnrollmentEffects` and `#allocateExtendedPrograms` appear only as definitions and public-barrel re-exports (`public/engine.ts`, `public/engine-finance.ts`); `lat.md/information-programs.md` line 25 claims allocateExtendedPrograms routes CRP through crpEnrollmentEffects.
- **Impact:** The documented CRP acre-exclusion/landlord-consent and extended-program allocation mechanics are dead; real CRP runs use `leases.ts#enroll_crp` and `finance/transfers-night.ts#crpRentalNight` instead.
- **Exact fix:** Either wire both helpers into `tools/registry/leases.ts#enroll_crp` and the Night CRP path with state-derived acres/rented/consent inputs, or remove the routing claim from `lat.md/information-programs.md` and mark the helpers advisory.
- **Positive regression scenario:** After wiring, enrolling a rented CRP parcel with landlord consent excludes its acres from rent and plantable acreage in persisted state.
- **Negative regression scenario:** A rented parcel without consent returns a specific rejection/standing hit and does not silently exclude acres.

### P-03 — `postFsaArcPlc` pays ARC/PLC only, never CRP [High]

- **Evidence:** `engine/programs.ts#postFsaArcPlc` filters `applications` with `entry.startsWith("arc_plc:")` at line 1155 and payments are keyed `fsa_paid:<year>:<crop>`; `crp:` keys never match.
- **Impact:** Any doc treating FSA day-215 settlement as CRP authority is wrong; CRP cash comes from a different Night subsystem.
- **Exact fix:** Keep the boundary explicit in `lat.md/information-programs.md` and add a negative-path regression asserting `crp:*` elections produce no `FSA_PAYMENT` entry.
- **Positive regression scenario:** A valid ARC election posts exactly one `FSA_PAYMENT` on day 215 and is idempotent on a second sweep.
- **Negative regression scenario:** A `crp:parcel` key on day 215 produces no `FSA_PAYMENT` ledger line and no `fsa_paid:` marker.

### P-04 — CRP live path ignores published calibrated terms and the parcel eligibility flag [High]

- **Evidence:** `tools/registry/leases.ts#enroll_crp` gates only on owned/leased tenure, active lease and stacking; `CRP_PAYMENT_CENTS_PER_ACRE = 15000`; `engine/finance/transfers-night.ts#crpRentalNight` pays on day 200 with a 25,000c fine. `engine/calibrated-finance.ts#CALIBRATED_PROGRAMS.crp` publishes 24,500-29,000c/acre, 10-15 contract years, annual cap 5,000,000c and payment month 10; `catalog/data/parcels.json#crp_ready_strip_35` carries `program_eligible`, which no engine reads.
- **Impact:** CRP is underpaid relative to published terms, has no multi-year commitment, no annual cap, and any owned/leased parcel can enroll.
- **Exact fix:** In `tools/registry/leases.ts#enroll_crp` read the parcel feature from `context.catalog.parcels`, require `program_eligible`, store a contract length from `CALIBRATED_PROGRAMS.crp`, and price from `crpRentalCentsPerAcre()` in `calibrated-finance.ts`; move payment day to the published month and enforce `annualCapCents` in `crpRentalNight`.
- **Positive regression scenario:** program_eligible strip enrolls and receives the published band rate at the published month; an ineligible parcel is rejected.
- **Negative regression scenario:** A non-eligible parcel or a second enrollment beyond the annual cap posts no cash and returns a specific code.

### P-05 — Acreage-report day 137 is not enforced [High]

- **Evidence:** `tools/registry/finance.ts#file_acreage_report` accepts any day 1..365 and returns OK with `deadlineDay` in data; `tools/registry/programs.ts#apply_grant` defaults `reportDay` to `FSA_ACREAGE_REPORT_DEADLINE_DAY` when `filedAcres` is omitted, so `fsaEligibility` can pass with no report at all.
- **Impact:** A late or missing acreage report does not withhold payment: `postFsaArcPlc` only checks `filedAcreageFor` keyed by crop/year, not the filing day.
- **Exact fix:** Record the report day in `files_acreage_report` and require `day <= FSA_ACREAGE_REPORT_DEADLINE_DAY` both in `apply_grant` eligibility and in `postFsaArcPlc`; stop defaulting a missing report to the deadline day in `tools/registry/programs.ts#apply_grant`.
- **Positive regression scenario:** A report filed on day 137 settles; a report filed on day 138 returns `ACREAGE_REPORT_LATE` and no payment.
- **Negative regression scenario:** An election with no filed report fails `fsaEligibility` with `MISSING_ACREAGE_REPORT` and posts no election.

### P-08 — `get_programs` exposes the raw seam only [Medium]

- **Evidence:** `tools/registry/observe.ts#get_programs` returns `state.programsState` verbatim; no catalog terms, eligibility, enrolled acres, deadlines or next enabling tool. Certification/program deadlines in `engine/observe-alerts.ts#programAlerts` cover only `arc_plc:` and `crp:` keys.
- **Impact:** Stage-7 disclosure of eligibility, enrolled acres, report/payment day and next tool is incomplete.
- **Exact fix:** Derive a program readout in `tools/registry/observe.ts#get_programs` from `engine/programs.ts#fsaEligibility`, `filedAcreageFor`, `fsaPaymentReadout` and catalog program definitions; include `apply_grant`/`file_acreage_report`/`close_program_documents` as enabling tools.
- **Positive regression scenario:** An enrolled ARC farm sees base acres, filed acres, day-137/day-215 deadlines and `close_program_documents` as the next tool.
- **Negative regression scenario:** A farm with no election sees an empty eligible list and no fabricated payment deadline.

### P-09 — Generic `crp` submission through `apply_grant` is a no-op receipt [Medium]

- **Evidence:** `tools/registry/programs.ts#apply_grant` only special-cases `arc_plc`, disaster and cost-share ids; a `crp` program id falls through to the generic branch that appends the string and returns `status: "submitted"` with no eligibility or payment.
- **Impact:** An agent following program docs to enroll CRP through apply_grant gets a false success and no cash, while the real tool is `enroll_crp` in the leases domain.
- **Exact fix:** Add a CRP branch in `apply_grant` that delegates to the same state-derived predicate as `tools/registry/leases.ts#enroll_crp`, or return `UNSUPPORTED_PROGRAM` with `enrollingTool: enroll_crp`.
- **Positive regression scenario:** `apply_grant(programId:"crp")` returns a specific redirect to `enroll_crp` and posts nothing.
- **Negative regression scenario:** A CRP string written by the generic path cannot be mistaken for an enrolled parcel by `crpRentalNight`.

Helpers or constants without a live production caller are findings, not passes. No source, test, catalog, config or `lat.md/` file was modified during this audit.
