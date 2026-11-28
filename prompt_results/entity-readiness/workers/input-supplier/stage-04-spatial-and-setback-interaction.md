# Stage 4 — Spatial and setback interaction

## Claim under audit

Do input purchases and terms read the persisted standing rather than a caller label, and are neighbour spatial flags used where a documented seam requires them?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-market.ts:622-628` | source-verified | availability from persisted score, not caller label |
| `input-market.ts:624-625,737` | source-verified | terms/price from persisted score |
| `catalog/data/community/neighbours.json` | source-verified | spatial fields belong to neighbour/water seams |
| `input-market.ts:618-619` | source-verified | `supplierStockUnits` caller value is ignored |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | input purchase | live tool | score-derived fill + price | ETA receipt | `state.reputation.input_supplier` | order data | adjusted cash | `input-market.ts:622-628,737` | source-verified |

No spatial/seam flag (`distance_km`, `bearing`, `sensitive_crop`, `water_body`) is documented for an input purchase; the prompt's spatial clause is a neighbour/water-backyard concern and is out of this counterparty's scope. Terms and price now read persisted state — the named suspect seam is **resolved**. The only material issue is attribution (I-01).

## Verdict

**Fully functional (source)** for state-derived terms; spatial clause not applicable. Runtime not re-probed.

## Regression scenarios

Positive: a score change alters both fill and price. Negative: a caller `supplierStockUnits` changes fill; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
