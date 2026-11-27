# README — Compost windrow (`compost`) entity-readiness audit

**Overall verdict: Partially functional.** Technical support is partial (exposed, reachable and settled loops exist, with the gaps below); economic viability is **not demonstrated** by this source-only audit.

- Persona: Compost windrow (`compost`), full 365-day horizon, seed `fb-audit-044` recorded but **no runtime probe executed**. Evidence classes: **source-verified** (direct read of current `src/` and `lat.md/`), **committed-artifact** (dated prior report, not proof of current behaviour), **runtime-probed** (a dispatcher/tick execution actually run), **historical** (superseded claim). No runtime probe was run in this audit.
- Identity authority: `MANURE_STORAGE_KINDS` (`manure-storage.ts:78-82`) lists only pit, lagoon, stockpile — **no** `compost windrow`. A windrow is produced by `buildCompostPile` (`:685-740`) from a registered facility's feedstock and bounded by `MAX_COMPOST_WINDROWS = 12` (`:96`, enforced `:706`). Turn/cure labour constants are `COMPOST_TURN_LABOUR_HOURS = 1.5` and `COMPOST_CURE_LABOUR_HOURS = 2` (`:92-94`).
- The prompt identity claim that `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` "load compost windrow" is false: none of the three tables has that key (**source-verified**; stale/absent symbols recorded as findings).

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
4. **Medium** — M-07: compost labour recorded but never charged/gated (`manure-storage.ts:92-94`).
