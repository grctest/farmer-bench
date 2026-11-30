# Stage 5 — Default

Verdict: **Fully functional on the engine path**. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Once-only guard | `COOP_CALL_DEFAULT_PREFIX<year>:<item.id>` (`coop-system.ts:201-207`) | Pass |
| Equity write-down | `capitalCallCents(equity, COOP_CALL_DEFAULT_EQUITY_PCT)` capped to ledger `coop_equity` (208-230) | Pass |
| Debt key | `coopCallDebtKey(year)` funds marker accumulates the call amount (231-236) | Pass |
| Standing hit | `adjustNeighbourStanding` and `adjustReputation` −`COOP_CALL_DEFAULT_STANDING_PENALTY` (261-272) | Pass |
| Year-end escalation | `scheduleEngineCoopFailure` fires only if a default key exists (`coop-system.ts:146-166`) | Pass |
| Due-day trigger | `settleDueCoopCapitalCalls` after 3 deferrals (`coop-system.ts:296-302`) | Pass |

## Complete trace

- **Public tool**: `pay_coop_call` recovers the debt marker (stage 4); no direct default tool.
- **Handler**: on the fourth due-night attempt, `applyCoopCallDefault` posts `losses` debit / `coop_equity` credit, removes the scheduled item, reduces `equityCents`, writes the debt key and standing hits, and emits `COOP_CALL_DEFAULT`.
- **Engine mutation**: all consequences share one function and one default-key guard; a replay removes the item with no second write-down.
- **Night caller**: `lending-night.ts:115`; year-end failure scheduling at 146-166.
- **Observation**: default notice text names `pay_coop_call`, but `NOTICE_TOOL_BY_CODE` has no code entry (COOP-04).
- **Ledger/NAV**: write-down is capped to the ledger asset so the invariant holds; debt persists in funds until paid; equity haircut applies in NAV.
- **Exact symbols**: `applyCoopCallDefault`, `COOP_CALL_DEFAULT_PREFIX`, `coopCallDebtKey`, `COOP_CALL_DEFAULT_EQUITY_PCT`, `COOP_CALL_DEFAULT_STANDING_PENALTY`.

## Finding

None at this stage. The missing non-destructive fourth-attempt rejection is COOP-03 (stage 3); shadow paths (COOP-01/02) can create additional calls that default separately.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. COOP-01 shadow call posts cash immediately; COOP-02 can stack a second call id in one year. Post-remediation context: Verified present: unique `COOPCALL-ENGINE-<year>` id, once-only default guard, capped equity write-down and ledger/equity parity. Current authoritative symbols: . Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
