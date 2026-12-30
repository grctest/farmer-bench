# Stage 12 — Economics, invariants and repeatability

**Verdict:** Partially functional · **Evidence class:** source-verified (source trace only; no 365-day run) · **Runtime probe:** not performed

## Scope

Reconcile a fixed-seed 365-day run through equity, capital calls, patronage, delivery premiums and default penalties into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`; repeat a second season for durability; report technical support and economic viability separately.

## Evidence matrix

| Chain | Symbol | What it does | Persisted | Invariant / scoring | Evidence |
|---|---|---|---|---|---|
| Membership | `join_coop` | pays `COOP_MEMBERSHIP_SHARE_CENTS` = 100,000 c into equity | `coop.equityCents`, `membershipShares` | `assertCoopState` equity == ledger | source-verified |
| Capital call | `scheduleEngineCoopCapitalCall` + `coop_capital_call`/Night | 10% of equity, due day+14 | `scheduled`, `capitalCallCents` | ledger | source-verified |
| Default | `applyCoopCallDefault` | 5% write-down, 10 standing, debt key | `coop_call_default_cents` | unreachable (COOP-C1) | source-verified |
| Delivery | `deliver_to_coop` | grade quote + 2% premium, shrink/drying | `deliveredBushels`, standing, inventory | ledger | source-verified |
| Patronage | `patronageNight` | 5 c/bu split 50/50 at day 365 | `cashPatronageCents`, equity, `patronizedBushels` | one `COOP_PATRONAGE` per year | source-verified |
| NAV | `scoring.ts#computeNav` | `coopEquityValueCents` at 15% haircut | - | `scoreFarmRun` breakdown | source-verified |
| Ledger | `postLedgerEntry` | balanced postings for every leg | journal | `assertLedgerBalanced` | source-verified |
| Invariants | `assertStateInvariants` | coop equity == `coop_equity`; delivered ≥ patronized; single year patronage; default debt ≥ 0 | - | Night close / validateAlways | source-verified |
| Second season | year-indexed once keys | `coop_call_deferrals:<callId>`, `settlement:coop-patronage-*:<year>` | persists across year | `lastPatronageYearIndex` | source-verified |

## Technical vs economic result

- **Technical support: partial.** Equity, patronage, delivery premium and ledger/NAV posting are wired and invariant-checked. The default leg is dead, the membership gate is missing on delivery and call tools, and early-paid calls reissue.
- **Economic result (source-derived, not probed):** a member with one share (equity 100,000 c) faces a 10,000 c call on day 44; a cash-short member is shifted 7 days up to the cap and then **never defaulted**. Delivering 1,250 bu at $5.00 + 2% pays about $6,375 gross minus drying; patronage adds 6,250 c, split 3,125 c cash / 3,125 c equity. A departed/failed member can still collect patronage by delivering after leaving.
- No claim is made that this relationship is profitable; the scripted reference (`farm-year-1y`) and a single seed do not establish entity profitability.

## Repeatability

- `deliveredBushels`/`patronizedBushels` are cumulative and year-keyed patronage guards survive a second season; `coop_call_deferrals` are call-id keyed (`COOPCALL-ENGINE-<year>`), so a new year starts fresh.
- The early-paid call reissue (COOP-H6) and the unreachable default (COOP-C1) break a clean second-season reconciliation.
