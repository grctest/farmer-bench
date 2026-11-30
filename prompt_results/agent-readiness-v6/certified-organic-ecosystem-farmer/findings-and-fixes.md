# Findings and fixes — certified organic ecosystem farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F09-01 — Medium — Catalog `organic` declares `transition_years:3`, `premium_pct:18`; `certificationUnreachab

**Finding (source-verified).** Catalog `organic` declares `transition_years:3`, `premium_pct:18`; `certificationUnreachableThisRun` returns `definition.transition_years * 365 > 365 - clock.day` (`:176`), i.e. `1095 > 365 - day`, true for every day of year 0, so the 18% premium cannot be earned in a 365-day run. Reachable in-season profiles are `organic_transitional` (0y/9%) and `pollinator_friendly` (0y/6%); `local_csa` (0y/12%) is channel-gated.

**Fix.** Add a one-season organic profile with an explicit reduced premium (or a designated entry tier), while keeping `unreachableThisRun` disclosure for the multi-year tier.

**Positive regression scenario (proposed).** Apply a reachable organic profile and assert a non-zero premium on a covered certified sale inside 365 days.

**Negative regression scenario (proposed).** Apply multi-year `organic` and assert `unreachableThisRun:true`, zero premium, no crash.

## Resolved since the prior audit

- **`auditCertificationsNight` unwiring resolved** — called by `finance/lending-night.ts#settlementSweepsNight`.

- **`withAutoRecordedWorkOrders` unwiring resolved** — `recordCompletedWorkOrder` called by `engine/scheduler/index.ts`.

- **`executeCommand` auto-log path resolved as intentional** (`@intentional-unwired`); design docs name both live callers.

- **`pollinator_friendly` values updated** — current catalog 0 years / 6% (prior 3-year/18% audit values stale).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Changed files: `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/scheduler/index.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
