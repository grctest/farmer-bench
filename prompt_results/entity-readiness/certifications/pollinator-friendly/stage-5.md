# Stage 5: Live path versus advisory

This document audits the **live path versus advisory** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Night audit | `auditCertificationsNight` `certifications.ts:592-694`, invoked by `engine/finance/lending-night.ts:132` | source-verified |
| Seeded draw | `certificationAuditFires:477-496` — `uniform(seed,'events',day,phase,'certification',appId)` vs 15% for pollinator | source-verified |
| Suspension | `suspendCertification:775-797` sets status, `suspendedUntil*`, `lastAuditPassed:false`; reinstatement via `reinstateCertification:819-860` called at `tools/registry/compliance.ts:1006` | source-verified |
| Fine | `settleCertificationFraudFines:510-574` posts `fines` debit plus cash/payable, marks violations inspected | source-verified |
| Sale-time audit | `:979-1005` independently suspends and records violations; skipped draws are recorded, not passed (`:655-658,677-680`) | source-verified |

## Gate assessment

Executed: Night audit is installed through `lending-night.ts:132`; sale-time audit independently fires. Effective: suspension, violation, fine and `lastAuditPassed:false` all persist; a skipped draw is not a pass. No gap found.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Night audit | `auditCertificationsNight` | source-verified |
| Seeded draw | `certificationAuditFires:477-496` | source-verified |
| Suspension | `suspendCertification:775-797` | source-verified |
| Fine | `settleCertificationFraudFines:510-574` | source-verified |
| Sale-time audit | `:979-1005` | source-verified |

## Findings raised by this stage

None.
