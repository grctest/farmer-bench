# Stage 2 — Record creation

The agent needs a callable way to record a chain audit and have that record mutate durable state. `recordChainAudit` does mutate a bounded, invariant-checked record — but it is **not exposed as a tool**. The only production callers are internal `manage_livestock` follow-ups and one `manage_bees` harvest action; no crop, grain or generic lot path can create a custody record through the public surface.

## What works

- `recordChainAudit` (`src/farmbench/engine/chain-audit.ts#recordChainAudit:85-115`) genuinely returns a new `FarmState` with `chainAudit.records` appended and `lastAuditYearIndex`/`lastAuditDay` stamped. The record carries `chainId`, `dutyId`, `status`, optional `evidenceTool` and `note`, and is capped at 64 rows (`:110`). [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- The seam is durable and validated: `assertChainAudit` runs from `src/farmbench/engine/state/invariants-advanced-systems.ts:224` and checks the record array and last-audit date (`:1003-1009`). [[lat.md/simulation#Farm state and invariants]]
- Live callers do exist for two domains: seven `manage_livestock` follow-ups (`src/farmbench/tools/livestock/registry-livestock-followups.ts:92,266,331,591,644,705,760`, e.g. premises ID at `:73-105`) and one `manage_bees` honey harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:253-281`, chain `apiary-season`/duty `harvest-sell`). Both write real state that `get_chain_audit` can read back.
- The honey harvest also mints a graded inventory lot with a valueCents and posts a balanced ledger entry before recording the audit (`registry-apiary-harvest.ts:238-273`).

## What is broken or missing for an AI agent

- **No exposed tool.** There is no `record_chain_audit` / `file_chain_audit` entry in any tool registry (grep for `record_chain_audit` and `chainId` across `src/farmbench/tools/` finds only the internal files above). An agent cannot call `recordChainAudit` directly; it can only trigger it as a side effect of specific livestock or bee actions.
- **No crop or grain caller.** `recordChainAudit` is never invoked from planting, harvest, storage, elevator or any sale handler. `LIFECYCLE_CHAINS` nevertheless defines a `crop-season` chain with duties `soil-test`, `plant`, `fertilize`, `spray`, `harvest`, `dry-store`, `sell` (`src/farmbench/engine/lifecycle-chains.ts:99-158`) and a `value-added` chain with a `traceability` duty (`:359-402`); all of those rows stay `missing` forever in `chainAuditReport`.
- **Record creation does not create lineage.** `recordChainAudit` only writes `state.chainAudit.records`. It does not set `lot.origin`, `seedLotId` or `harvestReport` — the fields `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:179-198`) actually checks. The honey lot minted in the same function that records `harvest-sell: complete` has no origin (`registry-apiary-harvest.ts:259-266`), so it is untraceable at sale despite a "complete" custody record.
- **No enabling tool in the observation.** No alert or opportunity points the agent at custody recording (stage 1), so the side-effect-only path is effectively invisible.

## How to fix

1. Register a `record_chain_audit` tool (domain `chains`, phase `M/A/E`) whose handler calls `recordChainAudit` with validated `chainId`/`dutyId` drawn from `LIFECYCLE_CHAINS`; validate against `allDuties()` (`lifecycle-chains.ts:417-421`) rather than accepting arbitrary ids.
2. Have the handler also write a lineage field on the named lot (`origin`/`seedLotId`) so a recorded duty changes `traceabilityComplete`, and return the affected `lotId`.
3. Add crop harvest and value-added processing callers so the `crop-season` and `value-added` duties stop reporting `missing`.
4. Add a fixed-seed integration test asserting that `record_chain_audit` both appends a durable row and flips a lot from `UNTRACEABLE` to traceable.

## Evidence

Source-verified: `chain-audit.ts:85-115`; `invariants-advanced-systems.ts:224,1003-1009`; `registry-livestock-followups.ts:3,92,266,331,591,644,705,760`; `registry-apiary-harvest.ts:11,238-281`; `lifecycle-chains.ts:99-158,359-402,417-421`; `food-safety.ts:179-198`. No `record_chain_audit` tool exists in `src/farmbench/tools/**`. Runtime dispatcher probe unavailable (see folder README).
