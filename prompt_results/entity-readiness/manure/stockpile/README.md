# README — Manure stockpile (`stockpile`) entity-readiness audit

**Overall verdict: Partially functional.** Technical support is partial (exposed, reachable and settled loops exist, with the gaps below); economic viability is **not demonstrated** by this source-only audit.

- Persona: Manure stockpile (`stockpile`), full 365-day horizon, seed `fb-audit-044` recorded but **no runtime probe executed**. Evidence classes: **source-verified** (direct read of current `src/` and `lat.md/`), **committed-artifact** (dated prior report, not proof of current behaviour), **runtime-probed** (a dispatcher/tick execution actually run), **historical** (superseded claim). No runtime probe was run in this audit.
- Identity authority: `MANURE_STORAGE_KINDS.stockpile = { label: "Solid stockpile", overflowFineCents: 8_000 }` (`manure-storage.ts:78-82`); `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile = 0.4` (`:266-272`) — the cheapest capacity and the smallest overflow fine among the three kinds. `registerManureFacility` accepts `kind:"stockpile"` (`tools/registry/manure-storage.ts:48`).
- `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) has no `stockpile` key; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552-604`) has `manure_storage`, not `stockpile`. The prompt identity clause is only partly accurate (**source-verified**).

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
