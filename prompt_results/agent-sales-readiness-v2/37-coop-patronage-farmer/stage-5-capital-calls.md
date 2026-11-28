# Stage 5 — Capital calls

**Works (source-verified).** `settleDueCoopCapitalCalls` (`src/farmbench/engine/coop-system.ts:277-385`) is a live Night caller (`src/farmbench/engine/finance/lending-night.ts:25,115`). It filters scheduled `kind: 'coop_capital_call'` items due on the exact day/year with a positive amount (`:281-288`), then for each:

- If cash is short but under `COOP_CALL_DEFERRAL_CAP = 3`, it shifts the due day by 7 and records `COOP_CAPITAL_CALL_DEFERRED` (`:303-335`).
- If cash is short at/over the cap, `applyCoopCallDefault` (`:193-273`) writes down 5% of equity, docks standing/reputation, records a recoverable debt under `coop_call_default_cents:<year>` and emits `COOP_CALL_DEFAULT` naming `pay_coop_call`.
- Otherwise it posts a balanced ledger entry debiting `coop_equity` and crediting `cash` for the full `callCents` (`:336-352`), refreshes `finance.cashCents` from the ledger (`:353-359`), removes the scheduled item, and increases `coop.equityCents` / `coop.capitalCallCents` (`:363-370`).

So a call really removes cash *and* increases the co-op equity asset; it is not a notice-only obligation. Terms are state-derived (`coopCapitalCallTerms`, `:89-104`): 10% of equity on day 30 with a 14-day notice, issued once per year by `scheduleEngineCoopCapitalCall` (`:112-138`, called at `lending-night.ts:114`). Agent tools `coop_capital_call`, `schedule_coop_capital_call` and `pay_coop_call` are exposed at `tools/registry/finance.ts:1520,1604,1817`.

**Broken / missing.** No finding in the settlement itself. The docs still describe settlement as a Night-only step (finding F-04), which is a documentation gap, not a wiring gap.

**Fix.** None in engine; update `lat.md/community-welfare.md` to name the three tools while keeping the Night pass authoritative.

Grounding: `lat.md/community-welfare.md#Cooperatives`, `lat.md/finance.md`, `lat.md/finance-night.md#Lending and covenants`.
