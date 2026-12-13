# Stage 1 - Orientation

Question: does `buildObservation` expose lot lineage, custody gaps and audit status before sale?

## Evidence chain

- Chain audit status is projected in `credentials.chain` (`src/farmbench/engine/observe-views.ts:1262-1290`): `complete`, `missing`, `waived`, the outstanding duty ids (bounded to `SALES_SLICE_LIMIT`) and `enablingTool: 'get_chain_audit'`. The `credentials` block only appears when a certification, identity-preserved lot, chain record or apiary exists (`observe-views.ts:1265-1298`).
- Lot lineage is projected per lot: `observe-views.ts:946` sets `traceable: traceabilityComplete(lot)` and `observe.ts:3022-3024` carries a persisted `residueTest`.
- Read tools: `get_chain_audit` returns the full `ChainAuditReport` (`src/farmbench/tools/registry/foundation.ts:1137-1139`), and `w3-read-tools.ts:455, 620` expose traceability and the audit report.
- Quotes/advisory surfaces also publish traceability: `src/farmbench/tools/registry/quotes.ts:641`.

## What works

The agent can see, before sale, whether the farm-level chain audit is complete and which duties are outstanding, and whether each inventory lot is traceable and has a persisted residue result.

## What is broken or missing

- **Lineage gaps are not explained.** `traceabilityComplete` is a boolean; the observation does not say which origin field is missing (`seedLotId`, `processedFromLotId`, `harvestReport`, `origin`), so an agent cannot tell what would fix a lot.
- The chain block is farm-global, not lot-specific: a honey or finished-good lot's traceability is reported as one farm number, with no mapping from outstanding duty to affected lot or herd.
- `credentials` is dropped entirely when there is no certification/identity/chain/apiary record, so a farm with untraceable lots and no chain records sees no chain hint at all.

## Agent impact

The agent knows a lot is untraceable but not why, and cannot connect a missing duty to the sale it blocks.

## Fix

Return `traceability: { complete: false, missingOriginFields: ['seedLotId'], ... }` per lot and include the chain block whenever any lot is untraceable, with the duty's `evidenceTool`/`toolNames` in the outstanding list.
