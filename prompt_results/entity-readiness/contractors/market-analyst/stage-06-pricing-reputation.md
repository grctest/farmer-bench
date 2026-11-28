# Stage 6: Pricing and reputation — market analyst

**Stage verdict: Partially functional.** The fee is fixed and state-waivable, but the published 50,000¢ is not the always-charged amount.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Fixed fee | `src/farmbench/engine/info-network.ts:119 / info-advice.ts:361-366` | source-verified | caller cannot set `costCents`; engine derives `visitCostCents` |
| State waiver | `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents:164-175` | source-verified | active `market_news` waives the visit fee |
| Standing-neutral | `src/farmbench/tools/registry/info-advice.ts:239,312-350` | source-verified | description states advice is standing-neutral; no `adjustReputation` caller in handler |

## Complete end-to-end trace

- `advisedVisitCostCents` and `advisedLagDays` read only active covering subscriptions (`info-subscriptions.ts:164-197`).
- Data publishes `subscriptionWaiver`, `publishedCostCents`, `coveredBySubscription` (`:322-329,588-590`).
- Buyer-reputation topic reports an existing band via `adviceTopicTruth` (`market-advice.ts:272-281`) without mutating it.

## Findings at this stage

MA-02: waiver is state-derived, not caller-adjustable, but under-disclosed; MA-05: standing-neutrality must be flagged explicitly.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
