# Findings and fixes — `arc_plc` program (FSA ARC/PLC)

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

### P-05 — Acreage-report day 137 is not enforced [High]

- **Evidence:** `tools/registry/finance.ts#file_acreage_report` accepts any day 1..365 and returns OK with `deadlineDay` in data; `tools/registry/programs.ts#apply_grant` defaults `reportDay` to `FSA_ACREAGE_REPORT_DEADLINE_DAY` when `filedAcres` is omitted, so `fsaEligibility` can pass with no report at all.
- **Impact:** A late or missing acreage report does not withhold payment: `postFsaArcPlc` only checks `filedAcreageFor` keyed by crop/year, not the filing day.
- **Exact fix:** Record the report day in `files_acreage_report` and require `day <= FSA_ACREAGE_REPORT_DEADLINE_DAY` both in `apply_grant` eligibility and in `postFsaArcPlc`; stop defaulting a missing report to the deadline day in `tools/registry/programs.ts#apply_grant`.
- **Positive regression scenario:** A report filed on day 137 settles; a report filed on day 138 returns `ACREAGE_REPORT_LATE` and no payment.
- **Negative regression scenario:** An election with no filed report fails `fsaEligibility` with `MISSING_ACREAGE_REPORT` and posts no election.

### P-01 — `fsaEligibility` is live despite stale documentation [Medium]

- **Evidence:** `tools/registry/programs.ts#apply_grant` calls `engine/programs.ts#fsaEligibility` at line 588 with state-derived enrolment day, report day, base acres, AGI proxy and conservation flag; `lat.md/agent-readiness.md` line 93 still calls it a caller-free helper.
- **Impact:** Auditors following the stale doc would miss the live gate; the gate itself does work at enrolment.
- **Exact fix:** Documentation-only: update the stale sentence in `lat.md/agent-readiness.md` (outside this audit scope) to state that `fsaEligibility` is called from `tools/registry/programs.ts#apply_grant`.
- **Positive regression scenario:** An AGI above `FSA_AGI_CEILING_CENTS` or no base acres returns `PROGRAM_CONFLICT` with reasons and posts no election.
- **Negative regression scenario:** A valid corn election on day<=30 with base acres and conservation compliance records `arc_plc:ARC:corn` exactly once.

### P-06 — Published Sep 16-Dec 11 FSA signup window is ignored by `apply_grant` [Medium]

- **Evidence:** `engine/calibrated-finance.ts#fsaSignupOpen` and `#FSA_CALIBRATED_RULES.signupStartDay=259/signupEndDay=345` are read only by `engine/fsa.ts#fsaPaymentReadout` which publishes `signupWindowUnenforced:true`; `tools/registry/programs.ts#apply_grant` gates only `state.clock.day <= FSA_ENROLMENT_DEADLINE_DAY` (30).
- **Impact:** Elections are accepted in a window the published calibration says is closed, and the readout admits the mismatch instead of enforcing it.
- **Exact fix:** Add `fsaSignupOpen(state.clock.day)` to the `apply_grant` ARC/PLC gate and set `signupWindowUnenforced:false` in `engine/fsa.ts#fsaPaymentReadout` once enforced.
- **Positive regression scenario:** An election on day 259 (Sep 16) succeeds; one on day 100 is rejected with a signup-window code.
- **Negative regression scenario:** A caller-supplied signup date argument is ignored; the gate uses `state.clock.day`.

### P-07 — Stale "harvest voids FSA payment" claim [Medium]

- **Evidence:** `lat.md/agent-readiness.md` line 93 says a harvested crop yields `FSA_SPOT_CHECK_FAILED`; `engine/programs.ts#fsaPlantedAcresForCrop` prefers standing crop, then same-year field history, then base acres, so a normal harvest does not void a filed payment.
- **Impact:** Auditors may wrongly record a live defect and miss the real missed-deadline gap (P-05).
- **Exact fix:** Documentation-only: correct the stale claim in `lat.md/agent-readiness.md`; keep the source fallback chain in `fsaPlantedAcresForCrop`.
- **Positive regression scenario:** After harvest, a filed acreage report within tolerance settles on day 215 using field-history evidence.
- **Negative regression scenario:** Filed acres more than 5% above the planted/history evidence still produce `ACREAGE_SPOT_CHECK_FAILED` and no payment.

### P-08 — `get_programs` exposes the raw seam only [Medium]

- **Evidence:** `tools/registry/observe.ts#get_programs` returns `state.programsState` verbatim; no catalog terms, eligibility, enrolled acres, deadlines or next enabling tool. Certification/program deadlines in `engine/observe-alerts.ts#programAlerts` cover only `arc_plc:` and `crp:` keys.
- **Impact:** Stage-7 disclosure of eligibility, enrolled acres, report/payment day and next tool is incomplete.
- **Exact fix:** Derive a program readout in `tools/registry/observe.ts#get_programs` from `engine/programs.ts#fsaEligibility`, `filedAcreageFor`, `fsaPaymentReadout` and catalog program definitions; include `apply_grant`/`file_acreage_report`/`close_program_documents` as enabling tools.
- **Positive regression scenario:** An enrolled ARC farm sees base acres, filed acres, day-137/day-215 deadlines and `close_program_documents` as the next tool.
- **Negative regression scenario:** A farm with no election sees an empty eligible list and no fabricated payment deadline.

Helpers or constants without a live production caller are findings, not passes. No source, test, catalog, config or `lat.md/` file was modified during this audit.
