# Findings and fixes — rumour reliability

All findings are **source-verified**; no runtime probe was executed (`bun` unavailable).

## MEDIUM-1 — Knowledge flags tighten generic advice fidelity but never change the named risk

`src/farmbench/engine/info-network.ts#KNOWLEDGE_FLAG_REDUCTION` publishes per-flag reductions (0.15 resistance, 0.25 grain rescue, 0.10 pesticide licence, 0.05 CDL, 0.12 finance). `knowledgeFlagReduction` has no live production caller; `adjustedRiskRate` has one — `src/farmbench/tools/registry/info-advice.ts:452` — where it is invoked as `adjustedRiskRate(1, knowledgeFlags)` and applied to *every* advice topic's fidelity. No flag reaches `application-constraints.ts#resistanceFactorAfterSpray`, grain-loss settlement or label gates.

**Fix:** consume each flag at its named authority (e.g. multiply the resistance base rate by `adjustedRiskRate(base, heldFlags)` in the spray decision, and the labour/vehicle risk base in `task-assignments.ts`), or scope the advice multiplier by topic so the resistance flag only tightens crop advice.

## MEDIUM-2 — Rumour `stale` flag is inert in the live briefing path

`src/farmbench/engine/info-network.ts#seededBriefingRumours` defaults `claimDay = observedDay`; its live caller `src/farmbench/tools/registry/observe.ts:317` passes only three arguments. `rumourItem` computes `stale = observedDay - claimDay > 2`, which is therefore always `false`. The agent receives a staleness field it can never use.

**Fix:** in `get_observation`, derive `claimDay` from the seeded RNG (e.g. `observedDay - Math.floor(uniform(seed,'advice',day,'rumour-age',0) * 4)`) and pass it as the fourth argument, so some briefings are genuinely stale.

## LOW-3 — Published rumour confidence is roughly half the reliability band

`info-network.ts#rumourItem` computes `confidence = reliability × uniformDraw` with the draw uniform over [0,1], so the expected confidence is ≈ half the published band (e.g. 0.35 weather claim → ≈0.18). An agent weighting by `RUMOUR_RELIABILITY` will systematically over-trust a briefing relative to its own `confidence` value.

**Fix:** either publish `confidence: reliability` and keep the draw in a separate `drawSeed` field, or document/return the expected-value scaling so the two published signals agree.

## Verified working (no fix needed)

- `seededBriefingRumours` deterministic via named RNG stream, seven non-empty items.
- `attend_event` registered, routed, fee-debited, phase/hour/cash gated, and persists flags.
- Flags reach `get_advice` fidelity and, through a bounded delivered price signal, a settled sale.
- Rumours are correctly `stateChange: false` and never mutate state.
