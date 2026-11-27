# Stage 12 — Unsellable and failed output

**Gate result:** Exposed ✓ (generic fallback) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-04, SF-06, SF-12).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crop-operations.md`, `lat.md/enterprise-economics.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Zero quote yields zero payable cash | `market-sale-paths.ts#settledLotPriceCents:137-147` | source-verified | Effective ✓ (generic) |
| Contract fallback factor/mode are live for discounted crops | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1013`, `#contractSettlementMode:1004-1010`; `market-sale-paths.ts:20-22` | source-verified | Effective (generic) |
| `assertStateInvariants` blocks invalid/double-sold lots | `state/invariants.ts#assertStateInvariants:102` | source-verified | Settled ✓ (generic) |
| A pollination-failed stem lot has no downgrade or phantom-inventory path | `crop-completion.ts:2517`; `crop-quality.ts#harvestQualityOverlay:714` | source-verified | **Effective ✗** (SF-06) |
| No hail/stand-failure retirement path for an ornamental stand | `crop-completion.ts:2394`; `phenology.ts` stand states | source-verified | Recoverable ✗ (SF-04) |
| No flower demand fallback (oilseed id is discounted, flower id is not) | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:968-990` | source-verified | Effective ✗ (SF-12) |
| No flower lot can be rejected at any outlet because none can be minted | `harvest.ts:538`; `schemas.ts:43` | source-verified | Reachable ✗ (SF-01/03) |

## Full trace

- **Public tool / action + schema.** `sell_spot`/`sell_direct`/channels, `manage_storage`, `get_observation`; generic schemas at `tools/registry.ts:802`.
- **Registration / availability predicate.** `registry.ts:578,714`; no flower lot to gate.
- **Handler.** Generic sale handler applies `settledLotPriceCents:123` and `lienSaleGuard:661`; zero quote → zero cash (`:137-147`), correct generic behavior.
- **Engine mutation.** No flower mutation: no rejected stem lot, no pollination-downgrade, no fallback conversion.
- **Scheduler / Night caller.** `tick.ts:26-43`; `marketing-contracts.ts#settleDueCollections` for known channels.
- **Persisted state and invariants.** `state/invariants.ts:102`; no flower state.
- **Observation / alert.** `buildObservation:2280` has no flower rejection or fallback alert.
- **Ledger / NAV settlement.** No cash mint — but only because no flower lot exists, not because a flower guard works.
- **Exact symbols.** `market-sale-paths.ts:20,123,137`; `timing-curves.ts:968,1004,1013`; `crop-completion.ts:2394,2517`; `crop-quality.ts:714`; `state/invariants.ts:102`.

## Defects

SF-06 (High): pollination failure cannot downgrade a lot. SF-12 (Medium): no demand fallback. SF-04 (Critical): no stand-failure/hail retirement. Generic no-cash-mint behavior is live but unreachable for flowers.
