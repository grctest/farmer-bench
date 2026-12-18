# Stage 11 — Failure modes

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Confirm the named failures are real and consequential: unpaid capital call, missed delivery default, standing collapse, wrong-entity confusion with `npc-prairie`, premium on non-conforming grain. For each, verify the guard fails safely — no cash mint, no duplicated equity, no silently reset standing — and recovery is actionable through a public tool.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified (COOP-M4) |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified |

## Failure-by-failure trace

1. **Unpaid capital call — real.** `scheduleEngineCoopCapitalCall` issues on day 30; `settleDueCoopCapitalCalls` defers up to `COOP_CALL_DEFERRAL_CAP=3`; `settleOverdueCoopCalls` → `applyCoopCallDefault` writes down 5% of equity, −10 neighbour standing + −10 `coopContract` reputation, books a recoverable payable, and emits `COOP_CALL_DEFAULT` with `pay_coop_call`. Recovery: `pay_coop_call` (restores equity, clears debt; standing scar kept — COOP-N3). No mint: balanced `losses`/`coop_equity`/`accounts_payable` postings; id-derived default marker prevents a second write-down. **Safe.**
2. **Missed delivery default — not a co-op default.** `applyDeliveryWindowMisses` posts an 8c/bu realized loss, lowers `counterpartyStanding[buyer]`, removes the booking and emits `DELIVERY_WINDOW_MISSED`, but writes no `coop_call_default:`/`coop_failure:` marker and does not move neighbour standing or the premium gate. Recovery: re-book via `schedule_delivery`, but the standing/premium consequence of the miss is missing (COOP-M1, COOP-H1, COOP-M4). **Partial.**
3. **Standing collapse — partial.** Reachable co-op actions can lower neighbour standing: two call defaults take 50 → 30 (`strained`), losing the `friendly` premium; failure takes another −15. Reputation `coopContract` can reach 35/40 band, but score-band blacklist requires a much lower score not reached by a single-season co-op path, so `BUYER_SUSPENDED` is not reachable from co-op actions alone. No silent reset exists; `pay_coop_call` does not restore standing (COOP-N3). **Safe / partial.**
4. **Wrong-entity confusion with `npc-prairie` — guarded.** `counterpartyKind` returns `npc_farm` for `npc-*` and `coop_buyer` for `coop_contract`/`coop`/`neighbour-coop`; `deliver_to_coop` hard-codes `COOP_DELIVERY_BUYER_ID`; `npc-prairie` lives only in the competitor arena (`competitors.json`). No alias conflates them. **Safe.**
5. **Premium on non-conforming grain — guarded.** `#neighbourSaleBlock` (hold/residue/traceability/grade), severe-moisture gate, `sellSpotLot` authoritative quote and `conformingBushels` patronage basis; caller premium/price go to `ignoredArgs`. A rejected lot posts nothing. **Safe.** (Lien gate still missing — COOP-M7.)

## Evidence matrix

| Failure | Class | Source | Result |
|---|---|---|---|
| Unpaid call real + recoverable | source-verified | `coop-system.ts#applyCoopCallDefault`, `finance.ts#pay_coop_call` | Confirmed |
| Missed delivery default | source-verified | `market-system.ts#applyDeliveryWindowMisses` | Refuted (COOP-M4) |
| Standing collapse | source-verified | `communityStandingBand`, default/failure deltas | Partial |
| Wrong-entity confusion | source-verified | `negotiation.ts#counterpartyKind`, `competitors.json` | Guarded |
| Premium on non-conforming grain | source-verified | `#neighbourSaleBlock`, `#deliver_to_coop`, `#sellSpotLot` | Guarded |
| No cash mint / duplicated equity / silent reset | source-verified | balanced postings, id-derived once keys, `assertCoopState` | Confirmed (structure) |

## Findings

- COOP-M4 (Medium), COOP-H1 (High), COOP-M1 (Medium), COOP-N3 (Low), COOP-M7 (Medium).

## Verdict

**Partially functional.** Four of five failure modes are real and fail safely; the missed-delivery-as-default mode is not simulated as a co-op consequence.
