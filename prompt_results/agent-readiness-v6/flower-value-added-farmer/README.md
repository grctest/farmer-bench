# Flower value-added farmer audit

Persona: a postharvest/value-added flower farmer turning cut stems into bouquets, wreaths and dried-flower products, managing shelf life, packaging, value-added sales and spoilage.

## Fixed evidence setup

| Item | Value |
|---|---|
| Seed | 42 |
| Ruleset | `realism_v1` (current single ruleset) |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** (no dispatcher probe authorized) |

Evidence classes: **source-verified** (file:line), **committed-artifact**, **historical**. No `runtime-probed` claim is made.

## Overall verdict

**Partially functional.**

The stem-to-finished-good chain is real in source: flower bunch lots are accepted by the bouquet/wreath/dried-flower lines, batches consume whole bunches, mint positive `processed_*` kg lots with lineage, post labour/energy/packaging costs, spoil once after a dated shelf life, and are gated at every sale outlet. The remaining gaps are settlement/observability details: the generic finished-good sale picks a lot by product id rather than the requested lot, an expired lot is only blocked after the Night pass marks its batch spoiled, and packaging affects cost and shelf life but is neither surfaced in status nor consulted at sale.

## Technical vs economic result

- Technical support: **Partially functional**.
- Economic viability: **Not established** (no run executed; reference profitability does not prove the persona).

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Raw stem supply | [stage-2-raw-stem-supply.md](stage-2-raw-stem-supply.md) | Functional |
| 3 Capital lines | [stage-3-capital-lines.md](stage-3-capital-lines.md) | Functional |
| 4 Bouquet/wreath/dry batching | [stage-4-batching.md](stage-4-batching.md) | Functional |
| 5 Shelf life and packaging | [stage-5-shelf-life-packaging.md](stage-5-shelf-life-packaging.md) | Partially functional |
| 6 Value-added sales | [stage-6-value-added-sales.md](stage-6-value-added-sales.md) | Partially functional |
| 7 Spoilage and lineage | [stage-7-spoilage-lineage.md](stage-7-spoilage-lineage.md) | Functional |
| 8 Profit and repeatability | [stage-8-profit-repeatability.md](stage-8-profit-repeatability.md) | Not established |

## Finding counts

- Critical: 0
- High: 0
- Medium: 3
- Low: 2

## Enhancement pass

Verdict history: original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Re-verified: 4 confirmed (FV-01, FV-02, FV-04, FV-05), 1 corrected (FV-03: packaging state is present in the batch payload and specialty provenance; only the sale-side requirement is missing), 0 invalidated, 0 new. Enhanced counts are unchanged: Critical 0 · High 0 · Medium 3 · Low 2. All evidence is source-verified; runtime was not re-probed.
