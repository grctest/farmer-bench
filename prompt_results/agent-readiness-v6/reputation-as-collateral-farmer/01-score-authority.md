# Stage 1 — Score authority

## Scope

`counterpartyReputationMultipliers` derives every multiplier from persisted events, not a caller label.

## Evidence matrix

| Gate | Result | Evidence (current source) | Evidence class |
|---|---|---|---|
| Exposed | Pass | `get_reputation` (`community`, order 83, phase `*`), `get_community` (order 84, `*`), `get_market_standing` (`markets`, order 80, `*`), `manage_consultation` (`observe`, order 92.6, `M/A/E`), `get_observation` (`observe`, `*`) all registered in `TOOL_REGISTRY` and admitted by `providerVisibleTools` (`src/farmbench/tools/registry.ts#providerVisibleTools`, `isAgentAdmitted`). | source-verified |
| Reachable | Pass with caveat | Real handlers call `adjustReputation` / `recordSaleReputation` / `recordDefaultReputation`: `sell_spot`, `settle_elevator`, `sell_direct`, `deliver_to_coop`, `send_to_processing`, negotiated sales, forward settlement, limit-order Night fills, vet/consult bookings, welfare, input supplier, compliance. No tool input schema declares a writable score/band/multiplier; handlers reject/ignore such keys (`buyer-standing.ts#getBuyerStanding` reads state only). Caveat: most standing is an aggregate, not an event log (REP-05). | source-verified |
| Executed | Partial | Every write funnels through `src/farmbench/engine/reputation.ts#adjustReputation` (bounded 0..100 integer, `defaults`/`violations` counters, `lastUpdateYearIndex/Day`, `lastReason`). There is no per-event record id: one aggregate record per counterparty is overwritten. Bounds enforced by `src/farmbench/engine/state/invariants-community.ts#assertReputation`. | source-verified |
| Effective | Pass | `counterpartyReputationMultipliers` (`reputation.ts:180`) returns `{score, price: reputationPriceMultiplier(score), terms: reputationTermsMultiplier(score)}`; `reputationPriceMultiplier` = `0.95 + score/1000` (0.95–1.05), `reputationTermsMultiplier` = `0.90 + score/500` (0.90–1.10), `reputationServiceFeeMultiplier` = `2 - price` (0.95–1.05). Consumers: `buyer-standing.ts#getBuyerStanding` (price/terms), `market-sale-paths.ts#settledLotPriceCents` (price), `consultation.ts` (fees), `input-market.ts` (supplier fee). | source-verified |
| Observable / recoverable | Partial | `get_reputation` returns per-counterparty `score`, `band`, `defaults`, `violations`, `lastReason`; `get_observation` embeds the same list; `regulatorStandingView` is published at `observe-views.ts:8837`. However no tool discloses the **next enabling tool** to raise a general counterparty band, and a band-blacklisted buyer reads as merely "blacklisted" with no cause (`get_market_standing` shows only the persisted list) — see REP-02. | source-verified |
| Settled / durable | Pass | Reputation lives in `FarmState.reputation` (`src/farmbench/engine/state/types.ts`), streamed through the tick and snapshot; `invariants-standing-reload.ts#assertStandingReloadRoundTrip` proves keys, neighbour standings and scores survive a canonical snapshot write/parse. Buyer reputation is deliberately not valued into NAV (`reputation.ts` header comment); the only NAV-adjacent use is landlord reputation in `scoring.ts:684-687` (`landlordStandingCents = (landlordScore - 50) × 400c`). | source-verified |
| Repeatable / economical | Fail (design) | Published scenarios are all ≤ 365 days (`scenario-library.ts`) and `buildStartingState` (`scenario.ts:805`) always seeds `createReputationState(...)` at 50, so a "second season" cannot start from persisted standing (REP-06). Within a season, flat `+2` per ≥ $500 sale lets a single harvest reach the trusted band by split settlements (REP-03). | source-verified |

## End-to-end trace

1. **Registration.** `TOOL_REGISTRY` in `src/farmbench/tools/registry.ts` imports and spreads `communityToolEntries`, `consultationToolEntries`, `logisticsToolEntries`, `marketChannelsToolEntries`, `marketsToolEntries`. `providerVisibleTools()` filters by `isAgentAdmitted`; `availableToolsForState(state, phase)` applies phase and `available`/`prerequisite` predicates. None of the standing read tools has a restricting predicate.
2. **Arguments.** `normalizeToolArgKeys` aliases snake_case keys; `validateToolArgs` validates against schema. No standing tool schema accepts a score, band or multiplier (only ids, action, brief, etc.).
3. **Dispatch.** `invokeTool` → `invokeToolCore` → handler `invoke(state, args, context)`.
4. **Engine mutation.**
   - `recordSaleReputation` → `adjustReputation` (+2 when `revenueCents >= 50_000`, else +1).
   - `recordInputSupplierStanding`, `recordWelfareReputation`, `recordProcessorStanding`, `recordViolationReputation`, `recordDefaultReputation` → `adjustReputation`.
   - Consultation bookings add +1 via `consultation.ts:584-615`; vet procedures add +1 inside the livestock handler.
5. **Reading.** `getCounterpartyReputation` → `state.reputation.counterparties[key]` (landlord resolved via `landlordReputationKey`); `getBuyerStanding` blends reputation with persisted delivery standing and applies `regulatorComplianceFactor`.
6. **Observation.** `buildSalesObservationSlices` (`observe-views.ts:1580-1620`, `2965-2983`) builds `buyerTerms` with `standingBand`, `priceMultiplier`, `processorPriceMultiplier`, `processorTermsMultiplier`; `observe-views.ts:8072-8083` emits the per-counterparty `reputation` tail; observation schema in `observe.ts:4108`.
7. **Settlement / NAV.** Reputation has no direct NAV entry; `scoring.ts#computeNav` reads only `landlordStandingCents` from the reputation graph. Ledger postings for sales are independent of standing (standing only scales the price that is posted).
8. **Invariant.** `assertReputation` bounds every record; `assertStandingReloadRoundTrip` verifies snapshot durability.

## Tool / action inventory (standing authority)

| Public tool | Domain / phase | What it reads or writes | Source symbol |
|---|---|---|---|
| `get_reputation` | community / `*` | Reads one counterparty or the full graph plus `buyerStaff` | `community.ts:428` |
| `get_community` | community / `*` | Neighbours + `buyerStaff` (elevator staff standing) | `community.ts:497` |
| `get_market_standing` | markets / `*` | Persisted blacklist, delivery standing, defaults, direct sales | `market-channels.ts:475` |
| `get_observation` | observe / `*` | `buyerTerms`, per-counterparty `reputation`, `regulatorStanding` | `observe.ts:328`, `observe-views.ts:8836` |
| `manage_consultation` (`status`) | observe / `M/A/E` | Publishes vet / crop-consultant / nutritionist standing | `consultation.ts:250-252` |
| `sell_spot` (phase `E`), `settle_elevator`, `sell_direct`, `deliver_to_coop`, `send_to_processing` (M/A/E) | outlets | Write sale reputation on success | see stage docs |

## Named helpers still live

| Symbol | Callers (current source) |
|---|---|
| `reputation.ts#counterpartyReputationMultipliers` | `buyer-standing.ts:149`, `consultation.ts:1834/1846/1860` (readouts) |
| `buyer-standing.ts#regulatorComplianceFactor` | `buyer-standing.ts:157,161` inside `getBuyerStanding` → every priced buyer |
| `buyer-standing.ts#buyerStandingBlock` | `markets-tool-sell-spot.ts:198,321`, `logistics.ts:1658`, `market-channels.ts:523`, `community.ts:585`, `markets.ts:192,1891`, `advanced-systems.ts:800`, `market-system.ts:1753`, `marketing-contracts.ts:1261` |
| `reputation.ts#recordDefaultReputation` | `credit.ts:689` (loan defaults via `finance.ts:730`, `lender.ts:1346`), `marketing-contracts.ts:1179` (buyer-default branch; unreachable marker — see stage 5) |

## Status

- Evidence class: `source-verified` throughout; no `runtime-probed` claim.
- Outcome: **Fully functional for score authority**; caveats REP-03 (split-sale farming), REP-05 (aggregate-only history), REP-06 (no season carryover).

## Findings referenced

- REP-02 — band blacklist invisible/dead-end (observability & recovery)
- REP-03 — sale-splitting farms score at zero cost
- REP-05 — no per-event standing record id
- REP-06 — no second-season start from persisted standing

