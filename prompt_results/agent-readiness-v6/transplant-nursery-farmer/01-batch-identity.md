# 01 — Batch identity

Stage question: do `TRANSPLANT_CROPS` and `raiseTransplants` create bounded
batches with unique ids and cell/batch caps, and can a forged id mint capacity?
**Yes — functional.**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool | `raise_transplants` (field_work, M/A/E, order 153) → `raiseTransplants(state, fieldId, cropId, cells, clock)` (`crop-animal-expansion.ts:841-878`) | source-verified |
| Profiles | 6 crops incl. flowers: pumpkin 28d/14d/12c/+2.0%, dry_bean 21/10/8/+1.5%, potato 35/21/15/+2.5%, sugar_beet 28/14/10/+2.0%, cut_flowers 28/14/12/+2.0%, sunflower_flowers 35/21/15/+2.5% (daysToReady/window/costPerCell/establishmentBonusPct) (`transplants.ts:17-66`) | source-verified |
| Nursery gate | Field must have `protectedStructure.kind` nursery/greenhouse else `TRANSPLANT_REQUIRES_NURSERY` + enabling tool (`:186-195`) | source-verified |
| Caps | `MAX_TRANSPLANT_BATCHES=12` live batches, `MAX_TRANSPLANT_CELLS=20,000`, safe-integer 1..20,000 else `INVALID_QUANTITY` (`:123-125,196-220`); cash check `INSUFFICIENT_FUNDS` (`:221-224`) | source-verified |
| Unique ids | `TRANS-<year>-<sequence>` from persisted monotonic `sequence` via `nextSequenceAfter` over live + pruned history (`:232-247,268-271`); expired batches pruned at raise time (`:211-217`) | source-verified |
| Cost posting | `cells × costPerCellCents` posted debit `seed` / credit `cash`, cash synced from ledger (`:248-271`) — prepaid, charged once | source-verified |
| Forged id | Ids are only ever minted here; consumption looks the id up in persisted batches (`plant_transplants`/`useTransplantBatch`, stage 02). No caller path creates a batch row | source-verified |

## Trace

Greenhouse/nursery field (via `manage_greenhouse`/structure tools) →
`raise_transplants` → profile + caps + cash checks → batch persisted on
`extendedSystems.transplants` with ready window `[ready, ready+window]` and
`healthPct` (default 100) → ledger posting. Batch lifecycle state is the
single source consumed later; there is no second minting path in source
(grep-verified callers of `raiseTransplants`: the expansion tool only).

## Residual

Expired batches are pruned only when a new batch is raised; until then they
occupy list space and alert output (stage 04). Cap counts only unexpired
batches at raise time (`:214-220`), so expiry cannot be farmed for capacity.
