# Stage 13 — Event-driven equity and patronage durability

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify capital-call and patronage events mutate persisted equity and cash on the next tick, `get_community` reflects updated co-op standing, the 4.2 km distance makes `neighbour-coop` a real nearby neighbour distinct from the competing `npc-prairie`, and equity/call history carry across the year boundary without reset or duplication.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified (COOP-N1) |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Source-supported, runtime not re-probed | source-verified |
| Repeatable and economical | Partial | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `schedule_coop_capital_call` (member-triggered call), `coop_capital_call`, `pay_coop_call`, `deliver_to_coop`, `get_community`, `get_reputation`, `get_coop_equity`.
- **Registration and availability predicate.** `financeToolEntries` 36–36.35, `communityToolEntries` 84.5; all admitted, `M/A/E` for mutations, no hidden prerequisites.
- **Handler / engine mutation on next tick.** On the Night tick, `lending-night.ts#settlementSweepsNight` calls `scheduleEngineCoopCapitalCall` (day 30) → `settleDueCoopCapitalCalls` → `settleOverdueCoopCalls` → `scheduleEngineCoopFailure` → `writeDownCoopFailure`; `coop-system.ts#settleDueCoopCapitalCalls` posts `coop_equity`/`cash` and increments `coop.equityCents`/`capitalCallCents`; `#applyCoopCallDefault`/`#writeDownCoopFailure` adjust `adjustNeighbourStanding` and `adjustReputation`. Patronage: `deliver_to_coop` posts cash/equity at delivery and increments bushel counters; `transfers-night.ts#patronageNight` closes the year once at day 365 (no new payment in the reachable path — COOP-N1).
- **Scheduler/Night caller.** `src/farmbench/engine/tick.ts#runTick` → finance composer (`finance-system.ts#createFinanceSystem`) → `settlementSweepsNight`/`patronageNight`; `src/farmbench/engine/observe.ts#buildObservation` reads the post-tick state each round.
- **Persisted state and invariants.** `coop.equityCents`, `cashPatronageCents`, `deliveredBushels`, `patronizedBushels`, `lastPatronageYearIndex`, `failedYearIndex`, `leftYearIndex/leftDay`; `programsState.funds/applications` for deferrals/default/payable; `neighbours[].standing`; `assertCoopState` guards all of it. No year-boundary reset exists; year-derived once keys prevent duplication.
- **Observation/alert.** `get_community` reflects the neighbour standing written by `adjustNeighbourStanding` (call default, failure, departure, on-time delivery via `mirrorNeighbourStanding`); `get_reputation('neighbour:neighbour-coop')` returns the same neighbour score; `get_reputation('coop_contract')` reports the reputation store (COOP-H1). Notices `NOTICE-COOP-CAPITAL-*`, `NOTICE-COOP-CALL-*`, `NOTICE-COOP-PATRONAGE`, `NOTICE-COOP-FAILURE`.
- **Ledger/NAV settlement.** Balanced postings; `coopEquityValueCents` NAV fold; `coop_patronage` income; `accounts_payable` on default.
- **Exact source symbols.** `coop-system.ts#settleDueCoopCapitalCalls`, `#applyCoopCallDefault`, `#writeDownCoopFailure`, `#coopCallDebtKey`, `#consolidateLegacyCoopCallDebt`; `transfers-night.ts#patronageNight`; `lending-night.ts#settlementSweepsNight`; `community.ts#adjustNeighbourStanding`, `#mirrorNeighbourStanding`; `scenario.ts#buildStartingState` (neighbours); `catalog/data/community/neighbours.json` (4.2 km), `catalog/data/competitors/competitors.json` (`npc-prairie`); `negotiation.ts#counterpartyKind`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Capital call mutates persisted equity/cash on tick | source-verified | `lending-night` sweep + `#settleDueCoopCapitalCalls` | Confirmed |
| Patronage mutates equity/cash on tick | source-verified | `deliver_to_coop` (synchronous) + `#patronageNight` (year-end top-up) | Confirmed at delivery; year-end path unreachable (COOP-N1) |
| `get_community` reflects updated co-op standing | source-verified | `adjustNeighbourStanding` writer + `#communityReport` reader | Confirmed |
| 4.2 km nearby neighbour distinct from `npc-prairie` | committed-artifact + source-verified | `neighbours.json:73-82`, `competitors.json:32-42`, `counterpartyKind` | Confirmed |
| Equity/call history carry across year boundary | source-verified | persisted fields, constant debt key, legacy consolidation, year-derived once keys | Source-supported; runtime not re-probed |

## Findings

- COOP-N1 (Low) — day-365 patronage pass does not mutate equity/cash in a normal season.
- COOP-H1 (High) — `get_community` neighbour standing is not the credential the channel settles on.

## Verdict

**Partially functional.** Capital-call event mutation, standing reflection, geographic identity and structural durability are present; the day-365 patronage event is a bookkeeping no-op in the reachable path, and runtime durability was not re-probed.
