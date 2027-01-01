# Certification auditor — FarmBench individual-entity audit

Source-first audit of `prompts/plan-prompt/contractors-19-certification-auditor.md`, re-derived from the current tree on 2026-12-28. The earlier static-anchor report files in this directory were replaced. `prior/` and `probes/` (if present) were not touched.

## Verdict

**Fully functional** (post-implementation, 2026-12-31; source-verified + targeted regression tests passed).

- **Technical support:** **Fully functional.** All fourteen audit findings (CA-01..CA-14) are implemented and covered by targeted tests: the audit-outcome marker is resolved once per application-year across Night, sale and packet paths; reinstatement preserves filed records and derives the audit flag; duplicate evidence cannot satisfy completeness; `expectedRecords` matches the completeness gate; livestock-product premiums are not misreported as capped; enrolment defaults to eligible-acre acreage and previews practice readiness in `get_certifications` and the observation; Night suspension emits a notice and skipped draws no longer set `lastAuditPassed: false`; reinstatement semantics are documented; invariants validate suspension/audit fields; the `apply_certification` schema requires a program identifier; `compile_audit_packet` routes fired draws through the same violation/fine authority; and every consumer resolves the transitional definition consistently.
- **Economic result:** **Not runtime-probed.** No fixed-seed dispatcher probe was run. Source-derived arithmetic remains the only economic evidence: `organic` needs a carryover year; `organic_transitional` breaks even at ~33.3 units/acre at 500¢/unit; `local_csa` at ~13.3 units/acre — see [12-profit-repeatability.md](12-profit-repeatability.md). One seed or one price would not establish entity profitability.
- **Overall verdict:** **Fully functional.**

### Audit-time verdict (2026-12-28, historical)

- **Technical support:** Partially functional — CA-01 (Critical) duplicate audit-outcome marker crash; CA-02 (High) reinstatement erases filed records; CA-03 (High) duplicate dated records evade the audit; plus CA-04..CA-14.
- **Economic result:** Not verified (no probe).
- **Overall verdict:** Partially functional.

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

**Post-implementation status (2026-12-31):** all entries above are fixed and verified; see the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md).
