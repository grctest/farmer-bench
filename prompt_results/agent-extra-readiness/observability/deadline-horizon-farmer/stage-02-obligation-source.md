# Stage 2 — Obligation source

**Claim under test:** trace `upcomingObligationItems` to see which obligations it returns inside its window.

**Source-verified.** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (lines 57–78) defaults `horizonDays = 30`, clamps to `[1,365]`, and admits items with `ordinal` in `[start, end]`. It collects payroll (`payroll-deadline`/`payroll-now`), payable scheduled kinds `contractor_booking`/`lease_payment`/`coop_capital_call` (`PAYABLE_SCHEDULED_KINDS`, lines 48–52), `state.obligations`, term loans, insurance premiums, lease rent (`LEASE_RENT_DAYS = [1,215]`), and property-tax installments. Entries with non-positive amounts are skipped (line 74).

**Live callers (verified):** `src/farmbench/engine/observe-views.ts` line 3040 (`upcomingObligationItems(state, 14)` → `cashFlow`), `src/farmbench/engine/observe-alerts.ts` line 608 (`namedDeadlines`, with `NAMED_DEADLINE_HORIZON_DAYS = 60` from observe-alerts.ts line 146) filtered to `lease_rent`, `src/farmbench/tools/registry/finance.ts` lines 849/899/1018/1181 for `get_upcoming_obligations`, and `src/farmbench/engine/farm-plan.ts` line 187. The helper is emphatically live.

`lat.md/finance.md#Obligations, tax, and bankruptcy` line 43 says the same items feed `Observation.cashFlow` and `get_upcoming_obligations` — verified.

**Runtime-probed.** At `--seed 1`, day 1, the deadline slice contained the lease-rent obligation; exact `cashFlow` numbers were not extracted in this probe.

**Verdict:** PASS — source verified, no dead symbol.
