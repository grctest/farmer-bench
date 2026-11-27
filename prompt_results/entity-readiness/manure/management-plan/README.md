# README — Manure management plan (`mmp`) entity-readiness audit

**Overall verdict: Partially functional.** Technical support is partial (exposed, reachable and settled loops exist, with the gaps below); economic viability is **not demonstrated** by this source-only audit.

- Persona: Manure management plan (`mmp`), full 365-day horizon, seed `fb-audit-044` recorded but **no runtime probe executed**. Evidence classes: **source-verified** (direct read of current `src/` and `lat.md/`), **committed-artifact** (dated prior report, not proof of current behaviour), **runtime-probed** (a dispatcher/tick execution actually run), **historical** (superseded claim). No runtime probe was run in this audit.
- Identity authority: MMP is compliance state, not a `MANURE_STORAGE_KINDS` entry. Constants: `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25_000`, `MMP_ANNUAL_FEE_CENTS_PER_AU = 15`, `MMP_ANNUAL_FEE_MIN_CENTS = 1_500`, `MMP_ANNUAL_FEE_CAP_CENTS = 50_000`, `MMP_RECORD_RETENTION_YEARS = 5` (`manure-management.ts:12-23`); `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000` (`compliance.ts:503`).
- No `MANURE_PROFILE_BANDS` or `WASTE_DUTY_REGULATIONS` entry named `manure management plan` exists (`manure-application.ts:37-66`, `waste-system.ts:552-604`). `MMP_CALIBRATED_FRAMEWORK.syntheticNThresholdEnforcement = "disabled"` (`manure-management.ts:65-78`) is verified; `file_report` handler hardcodes `+5` retention rather than importing `MMP_RECORD_RETENTION_YEARS` (`tools/registry/compliance.ts:144`).

## Stage documents
- [Stage 1: Identity and registration](stage-01-identity-registration.md)
- [Stage 2: Daily generation and storage dynamics](stage-02-daily-generation-storage.md)
- [Stage 3: Hauling, composting and land return](stage-03-hauling-composting-land-return.md)
- [Stage 4: Compliance and deadlines](stage-04-compliance-deadlines.md)
- [Stage 5: Application gates and setbacks](stage-05-application-gates-setbacks.md)
- [Stage 6: Live path versus advisory](stage-06-live-path-advisory.md)
- [Stage 7: Observation and alerts](stage-07-observation-alerts.md)
- [Stage 8: Failure modes and recovery](stage-08-failure-modes-recovery.md)
- [Stage 9: Profit, invariants and repeatability](stage-09-profit-invariants-repeatability.md)

## Cross-cutting
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regressions.
- [verification.md](verification.md) — what was read, what was not run, and prior-artifact reconciliation.

## Top findings (severity)
1. **High** — M-01: construction-review fine has no mapped enabling tool at observation (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`).
2. **Medium** — M-02: MMP filing invariant can reject a storage-only filing (`manure-invariants.ts:203-215`) — conditional.
3. **Medium** — M-03: facility condition never decays, NAV carries full cost (`manure-storage.ts`, `scoring-nav-helpers.ts:58-70`).
4. **Low** — M-11: record-retention constant not used by filing handler (`compliance.ts:144`).
