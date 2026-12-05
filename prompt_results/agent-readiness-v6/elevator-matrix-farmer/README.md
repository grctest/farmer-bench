# Elevator-matrix farmer — audit index

Seed/ruleset/horizon: not re-probed / single baseline / 365d. Evidence source-verified/committed-artifact/historical. Runtime NOT re-probed.

## Overall verdict: Partially functional
- Technical: Partially functional — get_elevator_matrix ranking, schedule_delivery capacity, haul_load booking consumption, settle_elevator and sell_spot settlement on shared settledLotPriceCents/getBuyerStanding, Night delivery-miss penalty+standing are source-live; freight charged before execution, partial-settle replay key, and matrix unit/empty-rank edges are defects.
- Economic: Not established — no persona run probed; committed reference seeds 1–3 unprofitable is scripted-driver artifact.

Stages: [01-orientation](01-orientation.md) Partially · [02-destination-ranking](02-destination-ranking.md) Partially · [03-slot-booking](03-slot-booking.md) Partially · [04-settlement](04-settlement.md) Partially · [05-reputation](05-reputation.md) Fully (source) · [06-missed-windows](06-missed-windows.md) Fully (source) · [07-profit](07-profit.md) Not verifiable (econ)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

Prior: V30-01 reputation-priced settlement — FIXED source-verified. V30-02 no public ranking tool — FIXED: get_elevator_matrix registered. Design docs: marketing-channels, crop-operations, crops, events-markets, community-welfare (reputation headings), finance, tool-catalog/plumbing/domains + README/CHANGELOG.
