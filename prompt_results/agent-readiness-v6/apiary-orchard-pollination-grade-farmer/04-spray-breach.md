# 106 Stage 4 — Spray breach

**Stage verdict: PARTIAL — breach is priced on the apiary side, never docked
from fruit grade (F106-02, still open).** Evidence is state-derived (real
work orders), the fee/standing consequences are real, but the orchard's
grade — the variable this persona exists to move — is untouched.

## Evidence matrix

| Gate | Evidence (source-verified) | Exact symbol |
|---|---|---|
| Exposed | No breach tool; surfaces as contract `deliveryBasis`/`bloomSpray`/`sprayOrderId` at settlement, spray label-check warnings (`POLLINATOR_ADJACENCY...`), and field-status hive-risk. | `work-order-label-checks.ts`; `observability.ts` hive-risk view |
| Reachable | `contractBloomSpray(state, fieldId, contract)` finds an `active\|complete` `spray_field` order on the field whose `lastProgressTick ?? createdTick` falls in `[startDay,endDay]` of the contract year. Undelivered proposals do not count. Caller labels are ignored. | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` |
| Executed | Night settlement: `bloomSprayBreach = evidence.bloomSpray && targetFieldId !== undefined`; full `bloomSpray` additionally requires the field in `floweringFieldIds` (stand-derived). `beekeeperFallout` docks 25% fee + 12 standing **only when not coordinated** (`pollinatorNoticeActive`); coordinated sprays dock 0. Drift path separately accumulates `beekeeperHit` → neighbour complaints. | `bees.ts` settlement block; `apiary-quality.ts#beekeeperFallout`; `beeDriftExposureFactor` drift branch |
| Effective (apiary) | `feeFactor = (1 − fallout.feeDockShare) × forageScale × coverage × settlementRiskFactor` on the delivery branch; contract persists `beekeeperFeeDockShare`, `bloomSpray`, `sprayOrderId`. Booking branch (0 delivered) pays flat 25% regardless of breach — fee dock is delivery-only. | `bees.ts` settlement block |
| Effective (fruit gap) | `harvestBlock` grade = thresholds on `perennialBlockFactor` only (≥0.85 US No.1, ≥0.7 US No.2, else `sample`→refused). No spray, pollination, or contract input. Annual harvest dock exists but is scoped: `beeHazardYieldFactor` (×0.88) runs only inside the `dry_bean\|sunflower` branch of harvest settlement, as a *value* factor, not an apple/perennial grade dock — and its `coloniesForaging` test counts any contracted colony anywhere (or any colony when no contract is active), not the field's seam. | `perennial-blocks.ts#harvestBlock`; `crop-quality.ts#beeHazardYieldFactor`; `crop-completion-harvest.ts` bee-hazard branch |
| Observable | Settlement `deliveryBasis` names bloom spray + order id; label checks name active contract ids + enabling tools (`manage_bees, spray_field`). Agent is warned before spraying adjacent to bloom (advisory in default policy; strict policy blocks pollinator hazards). | `bees.ts#deliveryBasis`; `work-order-label-checks.ts` |
| Settled/durable | Fee dock posts once at Night settlement into `custom_work` revenue (rent-out) — durable and single-posted. Standing hit posts via neighbour complaint path when a beekeeper neighbour exists. Fruit lot value, if any, is unaffected either way. | `bees.ts` ledger postings; `recordNeighbourComplaint` path |
| Repeatable/economical | Coordinated (notified) bloom sprays are explicitly free of fee dock — repeatable. Uncoordinated repeats dock each settled contract once. Economically the orchard pays no fruit-grade price for killing its pollinators on the block path. | `beekeeperFallout` |

## Trace

`spray_field` work order (scheduler) → Night `createApiarySystem` →
`contractBloomSpray` (persisted orders) → `beekeeperFallout` → `feeFactor`/
standing → contract record + ledger. The fruit branch
(`harvestBlock`/`sellPerennialFruitLot`) has no edge from this chain —
that missing edge is F106-02.
