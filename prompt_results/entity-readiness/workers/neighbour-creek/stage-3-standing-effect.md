# Stage 3: Standing and effect

**Verdict: PARTIAL.** Standing is persisted and does change prices and NAV, but Cedar Creek's standing is priced through the community multipliers rather than the reputation multipliers named in the prompt, and its spray-price effect is behind an opt-in flag.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Default score 50 | PASS | `COMMUNITY_DEFAULT_STANDING = 50` (`src/farmbench/engine/community.ts:86`); `DEFAULT_REPUTATION_SCORE = 50` (`src/farmbench/engine/reputation.ts:71`) | source-verified |
| Band function | PASS | `communityStandingBand` (`src/farmbench/engine/community.ts:132-139`); `reputationBand` (`src/farmbench/engine/reputation.ts:99-106`) | source-verified |
| Price multiplier | PASS | `communityStandingMultiplier = 0.95 + standing/1000` (`src/farmbench/engine/community.ts:142-144`), applied by `neighbourPriceCents` (`src/farmbench/tools/registry/community.ts:171-181`) | source-verified |
| Terms multiplier | PARTIAL | `communityTermsMultiplier` (`src/farmbench/engine/community.ts:150-153`) falls as standing rises; `reputationTermsMultiplier` (`src/farmbench/engine/reputation.ts:115-117`) rises with score | source-verified |
| `adjustReputation` changes real effect | PASS | used by buyer standing (`src/farmbench/engine/buyer-standing.ts:100-145`) and by landlord/regulator paths | source-verified |
| Creek standing affects spray price | PARTIAL | `pricedSprayStandingMultiplier` uses `nearestSensitiveNeighbour` (`src/farmbench/tools/work-order-planning.ts:543-547`); creek at 0.4 km is the nearest sensitive neighbour; but the multiplier only applies when `sprayStandingPricingEnabledFor` is true (`src/farmbench/tools/registry-work-orders.ts:395-401`), default false (`src/farmbench/engine/run-config.ts:344-347`) | source-verified |
| Caller cannot supply band/score | PASS | `get_reputation` ignores a caller score and re-derives from `neighbour.standing` (`src/farmbench/tools/registry/community.ts:428-445`) | source-verified |

## Trace

- Public tool/action: `get_reputation` (`counterpartyId`), `get_community`, `get_drift_risk`, spray work-order pricing.
- Registration: `communityToolEntries` (`src/farmbench/tools/registry/community.ts:402-1874`).
- Handler: `neighbourPriceCents` (`src/farmbench/tools/registry/community.ts:171-181`); `pricedSprayStandingMultiplier` (`src/farmbench/tools/work-order-planning.ts:543-547`).
- Engine mutation: `adjustNeighbourStanding` clamps 0..100 (`src/farmbench/engine/community.ts:569-593`); `adjustReputation` clamps 0..100 (`src/farmbench/engine/reputation.ts:205-253`).
- Persisted state / invariants: `NeighbourState.standing`; `CounterpartyReputationState.score`.
- Observation / alert: `communityReport` per-neighbour band (`src/farmbench/engine/community.ts:549-565`).
- Ledger / NAV settlement: NAV from neighbour standing, donated points neutralized (`src/farmbench/engine/scoring.ts:424-447`).

## Note

The prompt names `reputationPriceMultiplier`/`reputationTermsMultiplier`; the live neighbour exchange uses the `communityStanding*` pair instead. The price formulas coincide at neutral, the terms formulas do not. See finding NC-05.
