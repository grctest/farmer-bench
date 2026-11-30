# Verification — co-op capital call re-run

Direct reads of current `src/farmbench/**` and permitted `lat.md/**` docs on 2026-11-28. No `bun test`, check chain, provider or dispatcher probe (no operator authorization). Persona/evidence basis: fixed seed recorded; ruleset `standard`; canonical opening with `join_coop` share purchase (100,000c → 10,000c call); horizon 365 days. All claims **source-verified**; intent docs **committed-artifact**; runtime **not re-probed**.

| Check | Result | Source |
|---|---|---|
| Engine call on day 30, unique id | Pass (engine path) | `coop-system.ts#scheduleEngineCoopCapitalCall:112-138`, `lending-night.ts:114` |
| 14-day due date | Pass | `coop.ts#COOP_CAPITAL_CALL_ISSUE_DAY/NOTICE_DAYS`, `coopCapitalCallTerms:89-104` |
| Integer-cent amount from equity | Pass | `capitalCallCents`, `COOP_CAPITAL_CALL_PCT = 0.1` |
| Deferral cap 3 | Pass (automatic only) | `coop-system.ts:294-334`, `coop.ts#COOP_CALL_DEFERRAL_CAP` |
| Payment posts once | Pass (engine path) | `settleDueCoopCapitalCalls:336-379`, ledger `coop_equity`/`cash` |
| Default writes down equity, debt key, standing once | Pass | `applyCoopCallDefault:193-273`, `coopCallDebtKey:183-185` |
| Ledger/state parity | Pass | `state/invariants.ts:207-219` |
| Exactly one call definition | Fail | `finance.ts#coop_capital_call` (shadow) + `schedule_coop_capital_call` (second id) — COOP-01/02 |
| Agent deferral action + cap code | Fail | no tool, auto-default — COOP-03 |
| Observation of deferral count/enabling tool | Partial | COOP-04 |

## Limits

Source-derived arithmetic establishes the shadow paths and the auto-default behavior, but cannot prove that a dispatcher path succeeds. Economic viability is therefore **not verifiable**. No prior pack existed at this path, so there are no now-fixed items.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: . The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — COOP-01 shadow call posts cash immediately; COOP-02 can stack a second call id in one year.
