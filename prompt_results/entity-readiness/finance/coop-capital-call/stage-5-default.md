# Stage 5 — Default

## Claim under audit

`applyCoopCallDefault` writes down equity, adds a debt key and docks standing exactly once on the documented due day.

## Verdict

**Not functional (end-to-end)** (evidence class: `source-verified`).

The default function itself is correct in isolation: a `coop_call_default:<year>:<id>` marker prevents a second apply, it writes down `min(coop_equity ledger balance, 5% of equity)`, posts the remainder as an accounts-payable loss, adds `coop_call_default_cents`, and docks neighbour/co-op standing by 10. But in the production Night chain the predicate that would call it cannot be satisfied, so the default never fires for an unpaid call.

## Gate check

| Gate | Result | Evidence |
|---|---|---|
| Default consequence defined | Pass | `applyCoopCallDefault` (`src/farmbench/engine/coop-system.ts:212`): 5% equity write-down (`COOP_CALL_DEFAULT_EQUITY_PCT`, `coop.ts:45`), 10 standing (`coop.ts:42`), debt key (`coop-system.ts:196`), loss notice |
| Once-only guard | Pass | `defaultKey = coop_call_default:<year>:<item.id>` (`coop-system.ts:220-230`) |
| Debt key | Pass | `funds['coop_call_default_cents'] += writeDownCents` (`coop-system.ts:271-289`); spendable via `pay_coop_call` (`finance.ts:2757`) |
| Standing dock | Pass in isolation | `adjustNeighbourStanding(..., COOP_NEIGHBOUR_ID, -10)` and `adjustReputation(COUNTERPARTY.coopContract, -10)` (`coop-system.ts:319-331`) |
| Ledger / equity parity | Pass in isolation | `losses` debit / `coop_equity` credit equal to write-down; invariant enforces equality (`invariants.ts:322-333`) |
| Reachable from the Night loop | **Fail** | `settleOverdueCoopCalls` (`coop-system.ts:423`) runs after `settleDueCoopCapitalCalls` (`lending-night.ts:163-164`) and requires `dueDate <= today` (`431-441`); the earlier pass has already pushed the due date 7 days forward, so the predicate is never true. |
| Default on the documented due day | **Fail** | The only caller of `applyCoopCallDefault` in the codebase is `settleOverdueCoopCalls` (`coop-system.ts:445`), which is unreachable in a normal season. |

## End-to-end trace

| Field | Detail |
|---|---|
| Public tool | None required. Default is engine-driven. `pay_coop_call` is the recovery tool (`finance.ts:2757`); `coop_capital_call` is the preventive pay tool |
| Handler | `applyCoopCallDefault` (`coop-system.ts:212`) called only from `settleOverdueCoopCalls` (`coop-system.ts:445`) |
| Mutation | `scheduled` filtered; `extendedSystems.coop.equityCents -= writeDownCents`; `programsState.applications += coop_call_default:<year>:<id>` (+ payable marker); `funds[coop_call_default_cents] += writeDownCents`; notices += `COOP_CALL_DEFAULT`; neighbour/co-op standing −10; ledger `losses`/`coop_equity` and `losses`/`accounts_payable` |
| Night caller | `settlementSweepsNight` → `settleOverdueCoopCalls` (`lending-night.ts:164`), then `scheduleEngineCoopFailure` (`:165`) and `writeDownCoopFailure` (`:166`) |
| Observation | `COOP_CALL_DEFAULT` notice resolves to `pay_coop_call` (`observe-alerts.ts:5618`); `coopDefaultExposure` reports `debtCents` (`coop-system.ts:460`); `get_upcoming_obligations` publishes it (`finance.ts:1248`) |
| Ledger effect | Asset write-down (losses debit / coop_equity credit) plus booked payable (losses debit / accounts_payable credit) for the call remainder |
| Exact source symbols | `applyCoopCallDefault` (`coop-system.ts:212`), `coopCallDebtKey` (`coop-system.ts:196`), `settleOverdueCoopCalls` (`coop-system.ts:423`), `SETTLEMENT` order `lending-night.ts:162-166` |
| Evidence class | `source-verified` |

## Why the default is unreachable (source-derived proof)

Production order in `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:162-166`):

1. `scheduleEngineCoopCapitalCall`
2. `settleDueCoopCapitalCalls`
3. `settleOverdueCoopCalls`
4. `scheduleEngineCoopFailure`
5. `writeDownCoopFailure`

`settleDueCoopCapitalCalls` matches items where `dueDay === clock.day` (`coop-system.ts:540-548`). When cash is short it *always* shifts the item to `today + 7` and increments the deferral count, even when `deferrals >= COOP_CALL_DEFERRAL_CAP` (`coop-system.ts:557-611`). Consequently, at step 3 every still-scheduled call has `dueDate = today + 7`, and `settleOverdueCoopCalls` (`dueDate <= today`, `coop-system.ts:431-441`) matches nothing.

The following call (`settleOverdue…` conditions) also uses `deferrals > COOP_CALL_DEFERRAL_CAP` (strict `>`), i.e. a 4th deferral is required before default — a second, independent off-by-one relative to "after the published cap". It is moot while the ordering bug stands.

## Economic consequence

- A member with no cash at the due day keeps the call outstanding indefinitely; no equity is written down, no standing is docked, and `scheduleEngineCoopFailure` (which requires a `coop_call_default:<year>:` marker, `coop-system.ts:170-176`) never fires either.
- The member can still pay later via `coop_capital_call` (no default) or recover via `pay_coop_call` (only if a default marker exists — not reachable).
- This was not runtime-probed.

