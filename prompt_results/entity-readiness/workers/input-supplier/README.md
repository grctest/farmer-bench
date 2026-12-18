# Input-supplier counterparty entity audit (`COUNTERPARTY.inputSupplier`)

**Persona / evidence frame.** Seed `farmbench-audit-input-supplier-01` · ruleset `standard` · opening scenario `default home-place farm` (`engine/scenario.ts#buildStartingState`, named lessor `landlord-hansen`) · horizon 365 days / 4 phases a day / 1,460 ticks. Source-only audit: every current claim is **source-verified** against the checked-out `src/farmbench` tree; prior-folder content is **historical** only. **Runtime behavior was not re-probed** — no fixed-seed dispatcher probe, no `bun test`, no full check chain, no live model provider. No committed runtime artifact is treated as proof of today's behavior.

## Overall verdict

- **Technical support: Partially functional.** The input-supplier purchase loop is registered, reachable, priced and settled end to end, and the persisted score drives a real price multiplier and fillable quantity. One High defect (NEW-01) lets repeated place-then-cancel cycles mint standing without any delivery, so the "standing from settlement history" semantics are broken even though cash and ledger stay balanced.
- **Economic result: Not established.** Standing is price-relevant (score 50 → multiplier 1.0; score 100 → 0.95 on the farm's input price, plus fill factor 0.9 → 1.0), but no fixed-seed 365-day per-entity run or committed profitability artifact proves this entity's economics. Generic reference profitability does not establish it. The only source-derived economic result is an *exploit ceiling*, not a viability claim.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | NEW-01 |
| Medium | 2 | INS-01, INS-02 |
| Low | 1 | INS-03 |

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass (one caveat: INS-03) |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass (friction: INS-01) |
| 3 Executed | [03-executed.md](03-executed.md) | Pass with defect (NEW-01 sits here) |
| 4 Effective | [04-effective.md](04-effective.md) | Pass with defect (NEW-01, INS-02) |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial (INS-01, INS-03) |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass (state corruption risk from NEW-01 only) |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Partial (repeatable technically; economics unverified) |

- [findings-and-fixes.md](findings-and-fixes.md) — exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — method, evidence labels, resolved-since-prior-audit table, and probes not run.

## Resolved since prior audit (do not re-report open)

`inputAvailability` consumes persisted standing (`input-market.ts#inputAvailability`, callers at `input-market.ts:693` and `market-input-quote.ts:148`); quotes apply `reputationServiceFeeMultiplier` (`input-market.ts:800-803`, `market-input-quote.ts:130-133`); `PESTICIDE_STORAGE_CENTS_PER_L` / `STORAGE_EFFICACY_HALF_LIFE_DAYS` are the exported storage authorities in `sprayer-hygiene.ts`; `regulatorStandingView` is exported (`reputation.ts:492`); `recordInputSupplierStanding` is the single standing writer (`reputation.ts:390-420`). All re-derived from current source and **not** counted open. NEW-01, INS-01, INS-02 were re-verified and remain open; INS-03's prior definition is unavailable in this tree, so its label is retained for a re-derived Low drift item (see verification.md).
