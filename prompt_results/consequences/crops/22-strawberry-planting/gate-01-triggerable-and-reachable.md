# Gate 1 — Triggerable and reachable

**Verdict: Pass (source-verified).** Every strawberry consequence in scope is reachable through a registered public tool or a live Night tick. Two seams are intentionally absent (disease/stand-loss writer, year-end skip writer) and are recorded as gaps rather than reachable paths.

## Public tools (all registered in `perennialBlockToolEntries`, order 146.6–150.85)

| Tool | Phase | Availability gate | Handler / engine target | Reaches |
|---|---|---|---|---|
| `establish_perennial_block` | M/A/E | `isPerennialCropId(crop)` and `isTrainingSystem(sys)`; `perennialCapacityGate('establish')` | handler → `establishBlock` | block, structure, ledger, owner hours |
| `prune_perennial_block` | M/A/E | block exists; dormant window; season guard; `perennialCapacityGate('prune')` | handler → `pruneBlock` → `applyBlockWork` | prune stamp, frost-injury clear, ledger |
| `thin_perennial_fruit` | M/A/E | block exists; thin window; once per year; `perennialCapacityGate('thin')` | handler → `thinFruit` → `applyBlockWork` | `cropLoadPct`, load penalty |
| `harvest_perennial_block` | M/A/E | bearing age, not establishment day, not already harvested, `frostHarvestGateForField`; `perennialCapacityGate('harvest')` | handler → `harvestBlock` | lot, yield history, haircut, skip backfill |
| `sell_perennial_fruit` | M/A/E | none beyond lot existence/gate (no phase gate) | handler → `sellPerennialFruitLot` | cash, lot removal, lien/refusal |
| `remove_perennial_block` | M/A/E | block + structure + lien; `perennialCapacityGate('remove')` | handler → `removeBlock` | salvage, structure removal, field history |
| `record_block_yield` | M/A/E | block exists; score 0–1 | handler → `recordBlockYield(..., advisory=true)` | advisory-only history |
| `get_perennial_profiles` | `*` | read-only, always available | returns profiles + provisional | pre-commitment disclosure |
| `get_perennial_status` | `*` | read-only | blocks + alert count + payback flag | overdue care disclosure |

- Registration: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads `perennialBlockToolEntries`. No `availableToolsForState` name gate hides these; the only filters are phase and the in-handler predicates.
- Weakness: `sell_perennial_fruit` declares no `inputSchema`, so `validateToolArgs` is permissive for its `lotId` argument (F-06, Low).

## Omission / failure reachability

| Failure class | Reachable? | Path |
|---|---|---|
| Missed prune | Yes | do nothing through days 340–60; `perennialBlockFactor` reads missing season stamp |
| Overload | Yes | `thin_perennial_fruit(cropLoadPct>75)` in window |
| Skipped thinning | Yes | do nothing (but no penalty — F-04) |
| Late care rejection | Yes | call prune/thin outside the window → `PRECONDITION_FAILED` |
| Skipped harvest | Yes | do nothing in the bearing year |
| Frost/winter injury | Yes | Night agronomy tick calls `winterInjuryStampedField` with a cold below `frostHardinessForRunDay` |
| Disease carry-over / stand loss | Partially | `ROTATION_PATHOGEN_HOST_GROUPS` groups `strawberry` under `orchard_replant`, and replant succession reads a predecessor's disease; but no live writer creates disease (`recordBlockDiseasePressure` has zero callers) and no stand-loss state exists — gap F-02 |
| Buyer refusal | Yes | low quality → `sample` grade → `QUALITY_REFUSED`; disposal reachable via refund/forced-sale/processing-refusal branches |
| Removal | Yes | `remove_perennial_block` |
| Cold chain | No seam | lot is instant-sale by design; gap F-07 |

**Evidence:** source-verified. Migration/trigger by a caller is proved by code paths only; no dispatcher call was executed (not authorized).
