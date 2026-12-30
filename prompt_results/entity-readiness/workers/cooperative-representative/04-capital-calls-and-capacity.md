# Stage 4 — Capital calls, schedules and capacity

**Verdict:** Not functional (default leg) · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify `capitalCallCents` computes a real obligation with a due date and a consequence for missing it; calls are observable; missed calls reduce equity/standing; co-op capacity is published and bounded.

## Evidence matrix

| Gate | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Issue | none (engine) | `scheduleEngineCoopCapitalCall` (`coop-system.ts:125-155`) | day ≥ 30, equity > 0, key absent | appends `COOPCALL-ENGINE-<year>` due day+14 | `settlementSweepsNight` (`lending-night.ts:161`) | `scheduled`, `applications` guard | payable wall `get_upcoming_obligations` includes `coop_capital_call` (`obligations-night.ts:52-58`) | - | source-verified |
| Size | `get_coop_equity` / `schedule_coop_capital_call` | phase `*` / `M/A/E` | `capitalCallCents(equity, 0.10)` (`coop.ts:107-116`) | - | - | - | - | - | source-verified |
| Pay / defer | `coop_capital_call` | `finance.ts:2354-2515`, schema includes `defer` (audited `input-schema-fallbacks.ts:437-444`) | finds call `dueYearIndex <= yearIndex`, pays or shifts 7 days, cap 3 | posts `coop_equity` debit / `cash` credit; increments `coop.capitalCallCents` | - | `scheduled`, `coop_call_deferrals:<id>` | `COOP_CAPITAL_CALL_DEFERRED` / `DEFERRAL_CAP_REACHED` notices | ledger balanced; `assertCoopState` reconciles | source-verified |
| Manual schedule | `schedule_coop_capital_call` | `finance.ts:2518-2620` | refuses if a call exists for the due year | appends engine id | - | **missing `coop_call_scheduled:<year>` guard** | - | - | source-verified |
| Night settle | none (engine) | `settleDueCoopCapitalCalls` (`coop-system.ts:536-653`) | due-day match, cash check, shifts 7 days on shortfall | posts equity, removes item | `lending-night.ts:163` | `scheduled`, `coop.equityCents`, `capitalCallCents` | `COOP_CAPITAL_CALL` notice | ledger | source-verified |
| Default | none (engine) | `applyCoopCallDefault` (`coop-system.ts:203-310`) | **only caller `settleOverdueCoopCalls`** (`:423-448`) | 5% equity write-down, payable leg, debt key | runs **after** the due sweep (`lending-night.ts:164`) | `coop_call_default:<year>:<id>`, `coop_call_default_cents`, `coop_call_payable:<id>` | `COOP_CALL_DEFAULT` notice | ledger `losses`/`coop_equity`, `losses`/`accounts_payable` | source-verified |
| Capacity | `schedule_delivery`, `get_elevator_matrix` | `logistics.ts:142-201` | `receivingCapacityBu` 6000 for `coop_contract` | none | - | `scheduled` delivery items | matrix `remainingBu` | - | source-verified |
| Channel capacity | channel readouts | `markets.json:57` `daily_capacity_units: 4000` | not read by `deliver_to_coop` | - | - | - | channel readout | - | source-verified |

## Findings

- **COOP-C1 (Critical):** the unpaid-call default is unreachable. `settleDueCoopCapitalCalls` shifts the due date unconditionally even at the deferral cap, and `settleOverdueCoopCalls` (strict `>`, due ≤ today) runs after it. The published 5% write-down, 10 standing loss and recoverable debt never occur.
- **COOP-H6 (High):** `schedule_coop_capital_call` does not persist the year guard, so an early-paid call is reissued by the engine with the same id.
- **COOP-H2 (High):** `leave_coop` leaves scheduled calls and the call tools do not gate on active membership; a departed member can pay a leftover call back into equity.
- **COOP-M3 (Medium):** two published daily capacities (4000 vs 6000).
- **COOP-M1 (Medium):** no covering same-day booking is required for a delivery.
- Calls are observable on the payable wall (`get_upcoming_obligations` / cash-flow items) but the primary co-op observation omits the outstanding-call and deferral details (COOP-M4).
