# Stage 3 — Standing and gate

The suspected "caller-forgeable preferred band" seam is closed in current source. Standing is state-derived, the gate is a real dispatcher blocker, and the worse of state/persisted bands wins.

## What works

- `buyerStanding` (`apiary-quality.ts:457-505`) computes score/band from delivered and missed contracts, residue violations and years trading; `manageBeesStanding` (`registry-livestock-bees-actions.ts:1374-1405`) seeds counters from `derivedApiaryBuyerStanding` (`specialty-contracts.ts:99`) and reports caller overrides in `rejectedStandingArgs` as untrusted.
- At harvest, standing is recomputed from persisted counters (`registry-apiary-harvest.ts:251-271`), so it cannot be forged by a caller at grading time.
- At sale, the handler takes the worse of the state-derived band and the persisted bands (`registry-livestock-sales.ts:600-629`), sets `channelCapacityLb` from it (`:635-640`) and calls `buyerChannelGate` (`:634`). A suspended band returns `BUYER_SUSPENDED` with zero saleable pounds (`apiary-quality.ts:817-824`).
- `buyerChannelGate` is a live dispatcher gate, not an advisory helper: its only production caller is the sale handler. [[lat.md/marketing-channels#Direct channels]]

## What is broken or missing for an AI agent

- The gate rejects an oversized sale instead of partially filling it (stage 6), so a standing band can block the whole lot.
- `derivedApiaryBuyerStanding` reads contract state (`specialty-contracts.ts:99-140`); an agent that never enters pollination contracts starts at the default counters, so *improving* standing may be slow or impossible in one season.
- The band is observable (`observe-views.ts:1461`) but the band→capacity mapping is not (stage 1).

## How to fix

Partial-fill large lots against capacity and publish the band→capacity table in observation; document how delivered contracts raise standing.

## Evidence

- `src/farmbench/engine/apiary-quality.ts:457-505,813-840`; `tools/livestock/registry-livestock-bees-actions.ts:1374-1405`; `engine/specialty-contracts.ts:99-140`; `tools/livestock/registry-apiary-harvest.ts:251-271`; `tools/livestock/registry-livestock-sales.ts:600-640`.
- Probe unavailable (F-08). [[lat.md/community-welfare#Counterparty reputation]]
