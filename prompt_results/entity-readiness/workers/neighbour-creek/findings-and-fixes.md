# Findings and fixes: neighbour-creek

Ranked Critical / High / Medium / Low. No Critical or High finding was established from source.

## NC-01 (Medium) Night and spray-drift complaints do not mirror `neighbour:neighbour-creek`

- **Evidence class:** source-verified.
- **Evidence:** `recordNeighbourComplaint` only calls `adjustNeighbourStanding` (`src/farmbench/engine/community.ts:625-642`). The Night driver (`:1370-1468`) and the spray-drift chain (`:861-896`, called from `src/farmbench/engine/crop-interventions.ts:412-432`) use it. Only tool paths use `mirrorNeighbourStanding` (`src/farmbench/tools/registry/community.ts:157-169`).
- **Why it matters:** `get_community` reads `neighbours` while the observation `reputation` list and `get_reputation` without an id read the graph (`src/farmbench/engine/observe-views.ts:3699-3708`). After a drift complaint the two disagree; an agent can see a stale band and make a wrong mitigation decision.
- **Exact fix:** in `recordNeighbourComplaint`, after `adjustNeighbourStanding`, call `recordCommunityReputation(state, neighbourId, delta, 'complaint')` with the same delta, or mirror at the two call sites.
- **Positive regression:** seed a creek at 50, file one drift complaint, assert both `neighbours` standing and `reputation['neighbour:neighbour-creek'].score` fall by the same amount.
- **Negative regression:** a rejected complaint (unknown neighbour) must leave both stores unchanged.

## NC-02 (Medium) No single water-setback authority; the creek gate is advisory

- **Evidence class:** source-verified.
- **Evidence:** `waterSetbackGate` (30 m, creek distance as fallback) is only called by `get_drift_risk` (`src/farmbench/engine/community.ts:701-740`; `src/farmbench/tools/registry/community.ts:1863`). Irrigation enforces `fieldWaterSetbackCheck` at 10 m (`src/farmbench/engine/water-rights.ts:1382-1389`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts:85-106`). Manure reads `field.distanceToWaterM` (`src/farmbench/tools/registry/manure.ts:553-571`). Spray buffers read the nearest sensitive neighbour (`src/farmbench/tools/work-order-planning.ts:506-511`).
- **Why it matters:** the same water body is 400 m away in one model and 8/60 m in another; an action can be "safe" under one gate and "violating" under another, and the creek-specific 30 m rule never blocks anything.
- **Exact fix:** one resolver, e.g. `resolvedWaterSetbackM(state, fieldId)` that prefers the persisted water-body neighbour distance, with one published threshold used by spray, irrigation and manure.
- **Positive regression:** a field 5 m from water is refused by all three paths with the same code.
- **Negative regression:** a field 400 m from water is accepted by all three with no warning.

## NC-03 (Medium) Spray standing pricing is opt-in, so creek standing has no default spray-price effect

- **Evidence class:** source-verified.
- **Evidence:** `sprayStandingPricingEnabledFor` returns true only when `runConfig.sprayStandingPricingEnabled === true` (`src/farmbench/engine/run-config.ts:344-347`); the multiplier is applied only then (`src/farmbench/tools/registry-work-orders.ts:395-401`, `:2154`). `pricedSprayStandingMultiplier` itself always reads creek standing (`src/farmbench/tools/work-order-planning.ts:543-547`).
- **Why it matters:** in a default run the documented standing→spray-cost consequence is inactive; an agent cannot learn that keeping the creek happy lowers spray cost.
- **Exact fix:** enable the flag by default in `DEFAULT_RUN_CONFIG`, or apply the multiplier unconditionally and keep the flag only as an opt-out.
- **Positive regression:** with default config, a spray bill at creek standing 20 is strictly higher than at standing 80.
- **Negative regression:** a run with the flag explicitly false must reproduce today's bill exactly.

## NC-04 (Low) Water body has no first-class exchange interaction

- **Evidence class:** source-verified.
- **Evidence:** donation rejects `water_body` (`src/farmbench/engine/community.ts:94-97`; `src/farmbench/tools/registry/community.ts:268-278`); trade rejects it (`src/farmbench/engine/community.ts:99-102`; `src/farmbench/tools/registry/community.ts:873-884`); `share_equipment` accepts any neighbour (`src/farmbench/tools/registry/community.ts:1143-1149`).
- **Why it matters:** the stakeholder is mostly a passive setback/drift target; "discovery and interaction" is only partly realized.
- **Exact fix:** either add a riparian/water-quality action or document water bodies as complaint/setback-only counterparties and remove the equipment-share loophole for non-trading kinds.
- **Positive regression:** a documented water-body action succeeds and moves standing.
- **Negative regression:** donating or trading with a water body still returns `INVALID_COUNTERPARTY`.

## NC-05 (Low) Two standing models with divergent terms multipliers

- **Evidence class:** source-verified.
- **Evidence:** `communityStandingMultiplier`/`communityTermsMultiplier` (`src/farmbench/engine/community.ts:142-153`) versus `reputationPriceMultiplier`/`reputationTermsMultiplier` (`src/farmbench/engine/reputation.ts:109-117`).
- **Why it matters:** the prompt and some docs name the reputation pair, while neighbour exchange uses the community pair; terms move in opposite directions with standing, so readers can be misled.
- **Exact fix:** have one module delegate to the other, or document the mapping in `lat.md/community-welfare.md#Counterparty reputation`.
- **Positive regression:** at score 50 both pairs return exactly 1.0.
- **Negative regression:** at score 100 the documented multiplier equals the one the tool actually applies.
