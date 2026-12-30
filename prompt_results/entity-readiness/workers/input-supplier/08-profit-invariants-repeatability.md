# Stage 8 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year of interactions with `input_supplier` through any
price/term change and reputation movement, repeat a second season to prove standing
persists, and report technical support and economics separately.

## Fixed-seed plan recorded for this pass

- **Seed:** `input-supplier-audit-1` (not executed — no operator authorization)
- **Ruleset:** `realism_v1`, standard difficulty
- **Opening scenario:** canonical `buildStartingState` (opening cash 10,000,000c)
- **Horizon:** 365 days / 1,460 ticks

## Technical support (source-verified)

| Gate | Result | Evidence |
|---|---|---|
| State survives `runTick` | yes — `runTick` (`src/farmbench/engine/tick.ts:83`) does not rewrite `state.reputation` | `source-verified` |
| Invariants | `assertStateInvariants` (`state/invariants.ts:256`) runs `assertReputation` (`invariants-community.ts:200`): score integer 0..100, non-negative counters, valid day/year | `source-verified` |
| Persistence across year boundary | reputation is a plain `FarmState` field with no year reset; a 2-year run keeps the same `reputation.counterparties` map | `source-verified` |
| NAV/scoring | supplier standing is not valued into NAV; `scoreFarmRun` (`scoring.ts:1408`) prices landlord reputation and neighbour standing but not supplier standing (documented in `reputation.ts` header) | `source-verified` |
| Replay safety | per-order settlement marker `input_supplier_settled:<orderId>` and cancel marker `input_supplier_cancelled:<orderId>` prevent same-order double credit/dock | `source-verified` |
| Ledger | order posts a prepaid expense debit; cancel reverses with refund/fee — balanced via `postLedgerEntry` | `source-verified` |

## Economic result (source-derived, not runtime-probed)

- **Standing → price:** score 50 → multiplier 1.000; score 75 → 0.975; score 100 → 0.950.
  On a $1,000 order the advantage is $25 at 75 and $50 at 100.
- **Standing → availability:** factor 0.90 → 0.95 → 1.00.
- **Exploit cost:** NEW-01 place→cancel on any non-seed order worth ≥ $500 mints `+1`
  net standing for zero net cash after refund; repeating ~25 times reaches score 75 from
  50. SSH-02: 1-cent `seed-corn` orders mint `+1` each with no per-day cap.
- The separate-item economics are therefore not viable as published: the standing term
  is farmable, so the price/availability advantage is effectively free for an agent that
  loops orders.
- No fixed-seed 365-day dispatcher run was executed, so no runtime claim of a successful
  terminal state is made.

## Verdict

**Technically supported, economically exploitable.** The state is durable, invariant-checked
and NAV-neutral; the two standing-minting exploits (NEW-01, SSH-02) defeat the economic
meaning of the relationship.
