# Stage 5 — Replant execution

Replant work orders, second seed/labor cost, and a fresh stand. Evidence: **[SRC]**.

- Field-level `plant` now accepts a crust-thinned stand: `failedStand = stage === 'failed' || replantRecommended === true` (`registry-work-order-planting.ts:596-598`), and a `replant: true` argument creates the order with second-seed economics (`REPLANT_REQUIRED` at `:606+`; `replant: true` at `:1060`). [SRC]
- Previously reported issue — the field-scope tool could not execute the alert's replant while only a zone path reached settlement — is **resolved**: a single `failedStand` gate now guards both, and no unguarded zone path remains. [SRC]

Verdict: **works**; no current finding at this stage.
