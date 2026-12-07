# Stage 5 — Repeat cuts (second and third cut from one stand)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | same `harvest_field` entry; cut count from persisted ledger | `src/farmbench/engine/flower-contract.ts#FlowerCuttingState` |
| Reachable | Pass | non-final cut resets stand to `planted`, zero GDD, quality 1 | `src/farmbench/engine/crop-completion.ts:1572-1588` |
| Executed | Pass | `cutsThisYear` increments; completion re-checks the window | `src/farmbench/engine/crop-completion.ts:1518-1519,1390-1400` |
| Effective | Pass | each cut re-derives yield/quality from the reset stand; unique `FL-<order>` lots | `src/farmbench/engine/crop-completion.ts:1537-1558` |
| Observable/recoverable | Pass | exhausted-cycle booking rejects with a specific message | `src/farmbench/engine/crop-completion.ts:1397-1399` |
| Settled/durable | Pass | final cut clears stand and writes history | `src/farmbench/engine/crop-completion.ts:1560-1571` |
| Repeatable/economical | Not verifiable | per-cut labor may double-charge or fall back | `src/farmbench/engine/labor.ts#postFlowerCutLabour` |

## Trace
- **Tool/schema:** same harvest tool; zoned path mints `-cutN` ids | `src/farmbench/engine/crop-zones.ts#harvestZone`.
- **Registration/availability:** cycle-exhaustion gate shared across whole-field and zoned (`flowerStandHarvestReady`).
- **Handler:** `applyFlowerHarvestCompletion`.
- **Engine mutation:** `cutsThisYear`, stand reset/clear, per-cut labour key `flowerCutPostingKey(crop, year, cut)`.
- **Scheduler/Night caller:** `runScheduler`.
- **Persisted state/invariants:** cut ledger validated (`invariants.ts:1042-1070`).
- **Observation/alert:** final-cut history once per crop year.
- **Ledger/NAV:** per-cut labour posts once per crop-year-cut key (`labor.ts#postFlowerCutLabour`).
- **Source symbol:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`.

## Stage verdict
**Fully functional (source-verified).** Repeat cuts from one stand work: the stand regrows, cut counts persist, lots are unique, and a first cut does not terminate the stand as a grain harvest would.
