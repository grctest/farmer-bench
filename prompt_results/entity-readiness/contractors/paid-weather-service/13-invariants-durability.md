# Invariants, guard paths and 365-day durability

## Scope

Verify `assertStateInvariants` holds after subscription, advice, work decision
and `runTick`, and across the year boundary; that stale, insufficient-cash,
wrong-phase and duplicate paths fail safely; and that a fixed-seed 365-day run
using the weather service reaches terminal state without harness faults or
money minting.

## Evidence matrix

| Gate | Source symbol | Verified behaviour | Evidence class |
|---|---|---|---|
| Advice invariants installed | `invariants.ts:#assertStateInvariants` → `assertAdviceState` (`invariants.ts:204`) | registered in the hub's domain list | source-verified |
| Advice state bounds | `invariants-extra.ts#assertAdviceState` | caps `adviceRequestKeys` / `pendingAdviceRequests` / `weatherSignalRequests` at 24; unique keys; each pending request shape-valid; unique composite identity; delivered signals shape-valid; counters non-negative | source-verified |
| Tick enforcement | `tick.ts#runTick` (`assertStateInvariants(current)` at line 122) | full hub runs after every validated tick; summary tier always | source-verified |
| Year boundary | `info-state.ts#addInfoDays`, `infoNotExpired`, `adviceAlerts` | absolute `yearIndex*365 + day` arithmetic; expiry and alerts roll correctly across Dec 31→Jan 1; `adviceVisits` resets by `lastAdviceYearIndex` | source-verified |
| Night resolution | `market-advice.ts#advanceAdviceNight` (called `finance-system.ts:183`) | resolves due requests on the absolute day; keeps bounded delivered-signal map; no cross-year collision because signal ids embed `yearIndex:day` | source-verified |
| Stale path | `get_advice` `staleRead`, `adviceSaleDecision` | returns `STALE_ADVICE` with unchanged state; no invariant breach | source-verified |
| Insufficient-cash path | `get_advice`, `subscribe` | returns `INSUFFICIENT_FUNDS` before any ledger write | source-verified |
| Duplicate path | `get_advice`, `subscribe` | `DUPLICATE_ADVICE_REQUEST` / `ALREADY_ACTIVE` before any write; the only replay window is the 24-key ring (PW-21) | source-verified |
| Wrong-phase path | `get_advice` / `subscribe` | both `phase: '*'`; no phase lock (no WRONG_PHASE rejection is reachable here) | source-verified |
| Money mint | full advice path | fee debits `professional_fees` / credits `cash`; no asset is created; ledger post is balanced | source-verified |
| 365-day terminal run | — | **not run** (no fixed-seed dispatcher probe authorized) | not probed |

## Analysis

- The advice seam has an explicit invariant owner and is reached from the single
  `assertStateInvariants` hub on every validated tick. All collections are
  bounded (24 requests, 16 retained reads, 24 delivered signals) and checked.
- Expiry uses a fixed 365-day absolute ordinal, so the year boundary cannot
  revive or prematurely drop a read; `advanceAdviceNight` resolves due requests
  by the same comparison.
- Every rejection returns the original state; no rejection mutates cash or
  partial state.
- The only unverified element is a full 365-day run: no `runtime-probed`
  evidence exists for terminal state, harness faults, or a long-horizon
  year-boundary rollover. The committed `tests/unit/entity-readiness/...`
  suite is dated evidence and does not substitute (and its PWS-03 case targets
  the superseded gate path, PW-23).

## Outcome

**Source-pass; runtime not verified** — invariants and guard paths are
installed and fail closed in source; 365-day durability is not probed.

Evidence class: `source-verified`. No `runtime-probed` claim.

