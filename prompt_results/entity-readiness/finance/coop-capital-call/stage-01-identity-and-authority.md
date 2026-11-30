# Stage 1 — Identity and authority

Verdict: **Partially functional**. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Engine authority | `scheduleEngineCoopCapitalCall` (`coop-system.ts:112-138`), day 30 only, id `COOPCALL-ENGINE-<year>`, guard `coop_call_scheduled:<year>` | Pass |
| Night caller | `finance/lending-night.ts:114-115` | Pass |
| Shadow call | `coop_capital_call` (`tools/registry/finance.ts:1551-1630`) posts cash on any day | Fail (COOP-01) |
| Second id | `schedule_coop_capital_call` (1635-1735) uses `COOPCALL-<year>-<day>-<seq>` | Fail (COOP-02) |
| State membership | `join_coop` (1467-1540) buys the share; co-op seam required by all paths | Pass |

## Complete trace

- **Public tools**: `join_coop` establishes the seam; `coop_capital_call` and `schedule_coop_capital_call` are agent-facing call paths; `get_coop_equity` reads state.
- **Handlers**: the two agent tools ignore caller callPct/due dates (echoed in `ignoredArgs`) but derive terms from `coopCapitalCallTerms(state)` at the *current* day; the engine helper derives them from the day-30 clock.
- **Engine mutation**: engine path appends one scheduled `COOP_CAPITAL_CALL_KIND` item and a year guard; shadow path posts cash/equity immediately; agent scheduling appends a second id.
- **Night caller**: `scheduleEngineCoopCapitalCall` then `settleDueCoopCapitalCalls` run every night in the lending tail.
- **Observation**: `get_upcoming_obligations` shows the payable; `get_coop_equity` shows the equity.
- **Ledger/NAV**: only settled calls post `coop_equity`/`cash`; equity enters NAV at the 15% haircut (`coopEquityValueCents`).
- **Exact symbols**: `COOP_CAPITAL_CALL_ISSUE_DAY`, `COOP_CALL_SCHEDULED_PREFIX`, `coopCapitalCallTerms`, `coop_capital_call`, `schedule_coop_capital_call`.

## Findings

COOP-01 (High), COOP-02 (High) — two non-engine call definitions bypass or duplicate the day-30 authority.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. COOP-01 shadow call posts cash immediately; COOP-02 can stack a second call id in one year. Post-remediation context: Verified present: unique `COOPCALL-ENGINE-<year>` id, once-only default guard, capped equity write-down and ledger/equity parity. Current authoritative symbols: . Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
