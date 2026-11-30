# Stage 4 — Payment

Verdict: **Partially functional** (engine payment live; shadow paths bypass it). Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Shared ledger path | `settleDueCoopCapitalCalls` posts `coop_equity` debit / `cash` credit (`coop-system.ts:336-352`) | Pass |
| Once-only settlement | scheduled item removed after posting (360-362); no duplicate stamp found | Pass |
| State update | `equityCents + callCents`, `capitalCallCents + callCents` (363-369) | Pass |
| Invariant | ledger `coop_equity` equals persisted equity (`invariants.ts:207-219`) | Pass |
| Shadow immediate payment | `coop_capital_call` posts the same legs without a due item (`finance.ts:1589-1628`) | Fail (COOP-01) |
| Default debt payment | `pay_coop_call` clears `coopCallDebtKey` and restores equity (`finance.ts:1848-1909`) | Pass |

## Complete trace

- **Public tools**: `coop_capital_call` (shadow), `pay_coop_call` (post-default), `get_coop_equity`.
- **Handlers**: engine settlement requires a due `COOP_CAPITAL_CALL_KIND` item and available cash; `pay_coop_call` requires a positive `coop_call_default_cents:<year>` marker and returns `NO_DEFAULT`/`INSUFFICIENT_FUNDS` otherwise.
- **Engine mutation**: one balanced posting per settled call; default debt marker zeroed on payment (standing penalty intentionally not reversed).
- **Night caller**: settlement in `lending-night.ts:115`.
- **Observation**: `COOP_CAPITAL_CALL` notice on settlement; no enabling-tool mapping in observation (COOP-04).
- **Ledger/NAV**: equity rises by the paid amount; debt/standing consequences persist.
- **Exact symbols**: `settleDueCoopCapitalCalls`, `COOP_CAPITAL_CALL_KIND`, `coopCallDebtKey`, `pay_coop_call`.

## Findings

COOP-01 (High), COOP-04 (Medium).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. COOP-01 shadow call posts cash immediately; COOP-02 can stack a second call id in one year. Post-remediation context: Verified present: unique `COOPCALL-ENGINE-<year>` id, once-only default guard, capped equity write-down and ledger/equity parity. Current authoritative symbols: . Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
