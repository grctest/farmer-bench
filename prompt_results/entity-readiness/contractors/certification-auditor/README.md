# Certification auditor — FarmBench individual-entity audit

Source-first audit of `prompts/plan-prompt/contractors-19-certification-auditor.md`, re-derived from the current tree on 2026-12-28. The earlier static-anchor report files in this directory were replaced. `prior/` and `probes/` (if present) were not touched.

## Verdict

**Partially functional** (source-verified; no runtime probe was performed).

- **Technical support:** **Partially functional.** The certification counterparty is wired end to end: six catalog programs with the published terms, seeded annual audit draws at Night and on sale/packet paths, a live record-completeness gate, suspension and reinstatement, certified-sale premium resolution across every crop, forage, specialty, direct, elevator and livestock sale outlet, once-only ledger settlement, scoring/NAV inclusion and invariant registration. Two source-verified defects block a clean end-to-end season: a duplicate audit-outcome marker that trips `assertProgramsState` after a sale/packet draw ahead of Night (CA-01, Critical), and filed records being erased by `reinstate_certification` (CA-02, High). Duplicate dated records can also satisfy completeness and evade the audit (CA-03, High).
- **Economic result:** **Not verified.** No fixed-seed dispatcher probe was run (no operator authorization). Source-derived arithmetic: the 3-year `organic` program cannot pay inside a 365-day season (carryover only); `organic_transitional` (9% premium, 1,500¢/acre, 2 records/year) breaks even at ~33.3 units/acre at a 500¢/unit price; `local_csa` (12%, 800¢/acre) at ~13.3 units/acre — see [12-profit-repeatability.md](12-profit-repeatability.md). One seed or one price would not establish entity profitability.
- **Overall verdict:** **Partially functional.**

## Configuration recorded for this audit

| Item | Value |
|---|---|
| Fixed seed (declared) | `certification-auditor-2026-12-28` |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` over the standard catalog bundle |
| Horizon | 365 days (year 0, day 1..365); year-1 carryover considered for `organic` |
| Runtime probe | **not performed** |

## Evidence classes used

- `source-verified` — read from current `src/` on 2026-12-28.
- `committed-artifact` — checked-in catalog JSON / test files.
- `historical` — prior reports / operator notes (never used to establish current status).
- `runtime-probed` — **none** in this audit.

## Report contents

- [verification.md](verification.md) — anchors, commands/outputs, what was and was not run.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [01-identity-discovery.md](01-identity-discovery.md) — six programs, tool registration, missing `hire_inspector`.
- [02-real-effects-vs-records.md](02-real-effects-vs-records.md) — certified sale resolution versus record-only certification.
- [03-best-time-engage.md](03-best-time-engage.md) — transition lead times, unreachable programs, eligibility readout.
- [04-worst-time-audit-consequences.md](04-worst-time-audit-consequences.md) — incomplete records, false claims, suspension and fine.
- [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) — seeded audits, no capacity, idempotent enrolment, integer cents.
- [06-pricing-reputation.md](06-pricing-reputation.md) — premium/cost arithmetic and standing limits.
- [07-service-quality-gates.md](07-service-quality-gates.md) — Night audit, completeness, suspension/reinstatement.
- [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md) — lapse, failure, recovery.
- [09-fields-herds-machines-staff.md](09-fields-herds-machines-staff.md) — record coupling, no labour dependency, outlet parity.
- [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) — ledger posting, cash/NAV, scoring, persistence.
- [11-standing-reputation.md](11-standing-reputation.md) — standing neutrality.
- [12-profit-repeatability.md](12-profit-repeatability.md) — cost/risk versus premium, carryover.
- [13-invariants-guards-durability.md](13-invariants-guards-durability.md) — invariants, guards, 365-day durability.

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| CA-01 | Critical | Duplicate audit-outcome marker crashes `assertProgramsState` after a pre-Night sale/packet draw |
| CA-02 | High | `reinstate_certification` erases the filed `records` array |
| CA-03 | High | Duplicate dated records satisfy completeness and evade the audit |
| CA-04 | Medium | `expectedRecords` disagrees with `certificationRecordsComplete` for multi-year programs |
| CA-05 | Medium | Livestock-product premium is volume-capped despite the "not volume-capped" readout |
| CA-06 | Medium | Reinstated incomplete claim is re-suspended at sale but skipped at Night (inconsistent recovery) |
| CA-07 | Medium | `apply_certification` defaults `acres` to all-farm acreage and never previews practice readiness |
| CA-08 | Medium | Night audit suspension emits no notice; `lastAuditPassed` is false on skipped draws |
| CA-09 | Low | Stale `certification_reinstatement` deadline after a suspension lapses; wrong year rollover |
| CA-10 | Low | `reinstateCertification` forces `lastAuditPassed: true` even when status is still `applying` |
| CA-11 | Low | `assertCertifications` does not validate suspension dates or record dedupe |
| CA-12 | Low | `apply_certification` schema advertises ignored `answers`/`notes`; no required-alternative clause |
| CA-13 | Low | `compile_audit_packet` defaults to enforcing a draw and skips the violation/fine path |
| CA-14 | Low | Transitional-definition handling differs between read/write/sale paths |

The operator-note caveat that the audit-schedule readout lists per-day draws is **not current**: `seededAuditSchedule` returns only `basis`, `bookable`, `seedBound` and `auditProbabilityPct`.
