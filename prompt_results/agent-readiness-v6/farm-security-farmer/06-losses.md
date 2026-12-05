# Stage 6 — Losses / theftNight (79)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | n/a (Night pass) |
| Registration | `theftNight` composed in `createFinanceSystem` after leaseRentNight (`finance-system.ts:187`); events system runs earlier same tick (`systems.ts:139,160-162` before finance `:204-218`) |
| Handler | `theftNight(state, ctx)` (`finance/transfers-night.ts:161-221`) |
| Mutation | for each event `eventId==='theft' && startTick===clock.ticks`: severity high/medium/low = 25,000/10,000/2,500c × factor, rounded (`:172-180`); cash-capped debit losses/credit cash (`:181-208`); uncovered remainder → `postUncoveredObligation(next, clock, 'theft:<event.id>', …)` (`:209-218`) which debits `losses`, credits `accounts_payable`, once per source+year via application marker (`obligations-night.ts:288-328`, marker `:297`) |
| Night caller | theft event generated in events tick: theftDay seeded once/year, triggers only night of that day (`events.ts:776-793,825-833`), `startTick=clock.ticks` same tick ⇒ theftNight sees it. If the events system option is absent (`systems.ts:160`), no theft events exist at all |
| State/invariants | payables enter NAV via `outstandingObligationsCents` accounts_payable (`scoring.ts:1284`); cash invariant maintained by ledger postings |
| Observation | event itself + ledger memo `Theft loss: <id>`; no dedicated theft alert found — observation shows payable wall via obligations (`get_upcoming_obligations` includes payables) |
| Ledger/NAV | full raw loss hits NAV once: covered part via cash, remainder via payable — **prompt F3 (cash-capped, no receivable) is resolved in current source; terminology: remainder is a payable (expense debit), not a receivable** |
| File:symbol | `engine/finance/transfers-night.ts#theftNight`; `engine/events.ts` theft trigger; `engine/finance-system.ts#createFinanceSystem` |
| Verdict | Functional settlement. Once-per-tick: `startTick===ticks` guard means a missed same-tick pass loses the event forever (no retry) — acceptable by design, note only. At most one theft event/year in source (single seeded theftDay, severity from catalog definition). |
