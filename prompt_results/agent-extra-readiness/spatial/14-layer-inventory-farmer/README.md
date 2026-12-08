# Layer-inventory farmer

Lens: every declared layer and quality channel is allocated, advanced, hashed and persisted - not just moisture.

## Overall verdict

**Partially functional.** Allocation, per-channel accumulation/close, checksum hashing over the full `LAYER_NAMES` set, and snapshot/restore of every layer and channel all work. The gap is observability: the public `get_grid_status` tool exposes only the moisture layer's values, and the agent-facing checksum covers rasters only, so a non-moisture layer or a `qDay` change cannot be inspected through the tool surface. Several layers are also deliberately inactive on the default tick.

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

## Enhancement pass

Re-verified against current source (read/grep only; no runtime, no `bun test`, no lat CLI): 3 confirmed (LI-1, LI-3, LI-4), 1 corrected (LI-2 scope), 0 invalidated, 2 new (NEW-01 Medium, NEW-02 Low). NEW-01: N/P/K uptake is computed and discarded, so the nutrient rasters never advance. NEW-02: `compaction01`, `ph` and `organicMatterPct` rasters are static after allocation, making the compaction infiltration penalty inert. Counts are now 0 Critical / 0 High / 2 Medium / 4 Low.

## Technical vs economic result

- Technical: full inventory is allocated, hashed and persisted; observability of non-moisture layers is missing, and the N/P/K rasters never advance.
- Economic: not assessed. A fixed-seed 365-day run was **not re-probed**.

## Fixed evidence setup

seed 42, `realism_v1`, standard diversified farm, 365 days. Runtime not re-probed.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-1-orientation.md](./stage-1-orientation.md) | Layer/channel names exposed via tool schema; values not |
| 2 | [stage-2-allocation.md](./stage-2-allocation.md) | Every `LAYER_NAMES` entry gets a buffer |
| 3 | [stage-3-advancement.md](./stage-3-advancement.md) | M/A/E update accumulators; Night closes all channels |
| 4 | [stage-4-hashing.md](./stage-4-hashing.md) | Checksum covers all `LAYER_NAMES`; qDay only in checksumV2 |
| 5 | [stage-5-persistence.md](./stage-5-persistence.md) | Snapshot/restore round-trips every array |
| 6 | [stage-6-lod-estimate.md](./stage-6-lod-estimate.md) | Estimate 27 = actual 27; LOD-only |
| 7 | [stage-7-live-caller.md](./stage-7-live-caller.md) | Reserved layers inactive by default (documented); N/P/K read-only |
| 8 | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Mostly seed values for reserved layers |
| - | [findings-and-fixes.md](./findings-and-fixes.md) | 0 Critical / 0 High / 2 Medium / 4 Low (was 1 Medium / 3 Low) |
| - | [verification.md](./verification.md) | Checked / not checked / queries |

## Design docs read

`lat.md/spatial-realism.md#Grid truth`, `#Grid snapshots`; `lat.md/spatial-internals.md#Cell addressing and hashing`, `#Grid IO`, `#Level of detail`; root `README.md`.
