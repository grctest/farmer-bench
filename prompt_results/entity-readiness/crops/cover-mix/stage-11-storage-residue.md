# Stage 11 — Storage: no grain storage, residue by condition

**Stage question:** Does cover biomass stay out of grain bins, is residue return/decay modelled, and are grain moisture and self-heating rules explicitly not applied to `cover_crop` class?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Handling row has no safe-storage moisture, no test weight, zero-day harvest band | `src/farmbench/catalog/data/grain-handling.json` (cover_mix `cover_crop` row) | source-verified | confirmed |
| `harvestToInventory` refuses cover_crop before any bin logic | `src/farmbench/engine/harvest.ts#harvestToInventory` (~813) | source-verified | confirmed |
| Stored-quality shrink applies to real lots only | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified | confirmed |
| Residue is persisted on the field | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (`residueKgHa`) | source-verified | confirmed |
| Residue decays / feeds mineralisation | `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa`, agronomy residue dynamics | source-verified | confirmed |
| Mycotoxin / bin mixing / silo heating are lot-level and not reached | `src/farmbench/engine/crop-quality.ts` bin helpers; no cover lot exists | source-verified | confirmed |
| **Forage bale path stores cover biomass as hay** | `src/farmbench/engine/forage.ts#baleForage` (forage storage occupancy), `#FORAGE_STORAGE` | source-verified | **defect (CM-01)** |
| Residue fate (returned/removed) is expressible | `src/farmbench/engine/soil.ts#ResidueFate`; no tool threads it | source-verified | **advisory only (CM-12)** |

## Trace

Termination leaves residue on the field; the nightly agronomy pass decays residue and mineralises N through `dailyNitrogenMineralizationKgHa`; no inventory lot exists, so no bin, no moisture target and no rot clock is applied. This matches the design.

## Gaps

- The forage path puts cover biomass into hay storage and sale (CM-01).
- `ResidueFate` (returned vs removed) has no live caller, so "incorporated residue changes N mineralisation" and "removed residue forfeits the credit" are not exercisable by an agent (CM-12, Medium).
- No runtime probe.
