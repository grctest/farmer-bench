# 08 — Settlement and evidence across a season

## Question

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Answer — **Not cosmetic when enforced; unreachable by default**

The delivery-enforced loop posts real, ledger-backed value, not a notice:

- **Cash**: `settle_elevator` posted `settlementCents: 23,000` with ticket `SETTLE-WO-001-0-201-L-WO-001-ELEV`; `sell_spot` posted `netRevenueCents: 22,942` for a delivered lot; freight posted −3,330c. All cash deltas reconcile (`run/probe-enforced.out.json`).
- **Receivables**: spot settlement is cash-settled; no receivable is posted. Deferred-pay receivables live on a different channel (`marketing-contracts.ts:1431`) and are out of this lens.
- **Buyer standing**: `applyDeliveryWindowMisses` maps `elevator` 70 → 64 on the first missed window and posts the 8c/bu cash penalty; `get_market_standing` reads it (`run/probe-miss.out.json`).
- **Inventory/NAV**: enforcement changes the lot's storage structure (bin → `elevator` receipt) and forces freight before settlement; the default run leaves the lot in the bin while paying cash. So the seam changes the NAV composition, not only cash timing.

## Full 365-day season — scope of the probe

A complete 1,460-tick fixed-seed season was **not** run in this pass: a single `endPhase` takes ~1.6 s, so a season is ~40 minutes (same constraint recorded by the sibling haul-queue audit). Probes use the public dispatcher at fixed day 200 (and day 201/202 for misses) with `seed: '1'`, plus an injected harvested lot to exercise the sale loop. That is sufficient to prove the settlement path is live and real; a full-year NAV delta remains `source-verified`, not independently measured here.

## Season-level risk the probes expose

1. **Default-run bypass (F-01)**: across 365 days the default run can settle every spot sale direct, so delivery enforcement never contributes to the year's cash, standing or NAV unless a state seam happens to appear. The first `settle_elevator` call creates `state.elevator`, so enforcement can turn itself on mid-run after an unrelated settlement — an unpredictable, hidden transition for an agent.
2. **Observability (F-02)**: the agent cannot see the policy, so a season plan cannot budget haul freight, booking slots or queue wait up front.
3. **Standing is only observable after the fact** (`get_market_standing`); the miss notice's `enablingTool` is `manage_markets`, which does not fix a missed booking.

## Verdict

The delivery-required mechanic is real, state-mutating and settles cash/standing when the run-level seam is present. In a plain `--seed 1` run the gate is dead because of a duplicated predicate, so the "delivery enforcement farmer" cannot experience the mechanic without an explicit `enforceDelivery: true` per call or an external state seam.

