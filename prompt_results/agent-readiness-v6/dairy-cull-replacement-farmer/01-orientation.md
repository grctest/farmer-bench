# 1 — Orientation (prompt 72)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

`get_herd_status` (`tools/registry/foundation.ts`) publishes per herd: age
(`daysSinceBirth` or weight-derived), weight (flagged `weightEstimated` when
defaulted l.457-459), condition, SCC/fat/protein/tank, breeding, withdrawal
with blocking treatment, standstill (`standstillStatus` l.423), replacement
target (l.419), housing kind + occupancy/capacity (l.441-455), care ages.
`get_genetics` (`registry-livestock-depth.ts:808`) adds the genetics ledger
page, active head, and `replacementRate/TargetHead/Due` — but accepts
caller `cullRate/mortalityRate/growthRate` (l.830-836, DC-09).
Observation `culls[]` (`observe-views.ts:1041`, `SalesCullObservation`
`observe.ts:1675`) lists non-prime herds with class, monthsLate, reason and a
read quote — whose arithmetic differs from settlement (DC-03).
`get_processor_queue` (`markets.ts:1730`) exposes send_to_processing slots;
the depth processor path's slot ledger is not in that read.

Gaps: no single "empty stalls / replacements due" synthesis (housing
occupancy exists per herd; species cap headroom must be summed by the agent);
cull readiness for dairy is mis-signalled by DC-05; slot capacity for
`processor_delivery` requires attempting the call (`NO_DELIVERY_SLOT`).
