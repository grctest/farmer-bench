# Stage 2 — Amount

Verdict: **Fully functional**. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Published share | `COOP_CAPITAL_CALL_PCT = 0.1` (`coop.ts:31-32`) | Pass |
| Integer cents | `capitalCallCents` rounds `equityCents × pct` (`coop.ts:117-125`) | Pass |
| State equity | `coopCapitalCallTerms` reads `extendedSystems.coop.equityCents` (`coop-system.ts:93-103`) | Pass |
| Unique engine id | `COOPCALL-ENGINE-<year>` plus year guard (124-137) | Pass |
| Caller economics | `callPct`/`call`/`dueDay`/`dueYearIndex` echoed in `ignoredArgs` (`finance.ts:1559-1564,1643-1648`) | Pass |
| Ledger parity | `state/invariants.ts:207-219` requires ledger `coop_equity` = persisted equity | Pass |

## Complete trace

- **Public tools**: `coop_capital_call`, `schedule_coop_capital_call` (both derive terms; caller values ignored), `get_coop_equity`.
- **Handler**: `coopCapitalCallTerms` returns `{callPct, amountCents, dueDay: day+14 (wrapped), dueYearIndex}`; no caller amount enters state.
- **Engine mutation**: scheduled item `amountCents` or immediate ledger posting; `equityCents` updated by the same amount, preserving ledger parity.
- **Night caller**: settlement at due day.
- **Observation**: status/data report `callCents`, `callPct`, `dueDay`, `dueYearIndex`.
- **Ledger/NAV**: `coop_equity` debit / `cash` credit; haircut-valued equity in NAV.
- **Exact symbols**: `COOP_CAPITAL_CALL_PCT`, `capitalCallCents`, `coopCapitalCallTerms`, `coopEquityValueCents`.

## Finding

None at this stage. The duplicate-id problem is COOP-02 (stage 1); the shadow posting is COOP-01.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. COOP-01 shadow call posts cash immediately; COOP-02 can stack a second call id in one year. Post-remediation context: Verified present: unique `COOPCALL-ENGINE-<year>` id, once-only default guard, capped equity write-down and ledger/equity parity. Current authoritative symbols: . Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
