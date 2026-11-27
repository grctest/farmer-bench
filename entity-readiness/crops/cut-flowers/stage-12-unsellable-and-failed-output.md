# Stage 12 — Unsellable and failed output

**Gate result:** Exposed ✓ (generic fallback) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-03, CF-06, CF-09).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crop-operations.md`, `lat.md/enterprise-economics.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| A zero market quote yields zero payable cash in `settledLotPriceCents` | `market-sale-paths.ts#settledLotPriceCents:137-147` | source-verified | Effective ✓ (generic) |
| Contract fallback factor and mode are live for discounted crops | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1013`, `#contractSettlementMode:1004-1010`; `market-sale-paths.ts#contractFallbackPriceCents:20-22` | source-verified | Effective (generic) |
| `assertStateInvariants` prevents double-sale/invalid lots | `state/invariants.ts#assertStateInvariants:102` | source-verified | Settled ✓ (generic) |
| `UNSELLABLE_CROP` guard exists for cover-crop/no-price lots | `harvest.ts#harvestToInventory:539-546` | source-verified | Effective (generic) |
| No florist grade gates, so a rejected/downgraded bunch cannot be routed | `grade-discounts.ts:19-56` | source-verified | Effective ✗ (CF-06) |
| Flower id is not a discounted crop → no fallback on an unsigned florist lot | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:968-990` | source-verified | Effective ✗ (CF-09) |
| No stand-failure or post-cut-4 retirement path for flowers | `crop-completion.ts:2394`; `phenology.ts` stand states | source-verified | Recoverable ✗ (CF-04) |
| No flower lot can be rejected at any outlet because none can be minted | `harvest.ts:538`; `schemas.ts:43` | source-verified | Reachable ✗ (CF-01/03) |

## Full trace

- **Public tool / action + schema.** `sell_spot`/`sell_direct`/`market channels`, `manage_storage`, `get_observation`. Generic schemas at `tools/registry.ts:802`.
- **Registration / availability predicate.** `tools/registry.ts:578,714`; no flower lot to gate.
- **Handler.** Generic sale handlers apply `settledLotPriceCents:123` and `lienSaleGuard:661`; a zero quote returns zero cash (`:139-147`) rather than minting, which is the correct generic behavior.
- **Engine mutation.** None for flowers — no rejected lot, no cull sale, no fallback conversion exists because there is no flower lot.
- **Scheduler / Night caller.** `tick.ts:26-43`; `marketing-contracts.ts#settleDueCollections` for known channels.
- **Persisted state and invariants.** `assertStateInvariants:102`; no flower state.
- **Observation / alert.** `buildObservation:2280` has no flower rejection/fallback alert.
- **Ledger / NAV settlement.** No cash mint occurs — but only because the lot cannot exist, not because a flower fallback gate works.
- **Exact symbols.** `market-sale-paths.ts:20,123,137`; `timing-curves.ts:968,1004,1013`; `harvest.ts:539`; `state/invariants.ts:102`; `lender.ts:661`.

## Defects

CF-09 (High): no demand cap or fallback for an unsold florist lot. CF-06 (High): no florist grade gates. CF-04 (Critical): no stand-failure/post-cut-4 retirement. The generic no-cash-mint guard is verified live but is unreachable for flowers.
