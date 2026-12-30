# Stage 6 — Observation and alerts

## Scope

Verify the relevant status tool and `buildObservation` disclose `input_supplier`'s
standing band, distance/bearing where relevant and the next enabling tool; a hidden
standing change is agent friction.

## Evidence matrix

| Disclosure | Location | Contents | Evidence |
|---|---|---|---|
| Generic reputation slice | `src/farmbench/engine/observe.ts:5582` `buildObservation` → `observe-views.ts:8099` | every counterparty: `counterpartyId`, `score`, `band`, defaults, violations, lastReason, lastUpdate day/year | `source-verified` |
| Supplier standing query | `get_reputation` (`community.ts:428`) with `counterpartyId: 'input_supplier'` (seeded) or `'input_supplier:<id>'` | stored record + `band` | `source-verified` |
| Quote standing | `get_input_market` quote (`market-input-quote.ts:192`) | `supplierStandingPriceMultiplier` only — **no score, no band, no next enabling tool** | `source-verified` |
| Order receipt | `order_input` data (`input-market.ts:991-994`) | `supplierStandingKey`, `supplierStandingScore`, `supplierStandingPriceMultiplier`, `supplierStandingDelta` | `source-verified` |
| Cancel receipt | `cancel_input_order` data (`input-market.ts:507`) | `supplierStandingDelta` | `source-verified` |
| Alerts | `buildObservation` alerts/notices | none for supplier-standing change or low standing | `source-verified` |
| `get_community` | `community.ts:497` | neighbours only, no supplier | `source-verified` |
| Spatial disclosure | — | N/A (supplier not a neighbour) | `source-verified` |

## Finding

- **INS-01 (Medium)** — there is no supplier-specific standing view. The quote that
  prices the order publishes only the multiplier; the agent must make a second call to
  `get_reputation` to learn the score or band, and no surfaced field names a next
  enabling tool (e.g. how to raise standing or which supplier is scarce). The
  `buildObservation.reputation` slice does carry score and band for the seeded global
  key, but per-supplier keys only appear there *after* they are written.
  `source-verified`.

## Verdict

**Partially functional.** Standing is observable after the fact (observation slice,
`get_reputation`, order receipt) but not disclosed on the pricing surface and carries
no next-enabling-tool guidance.
